import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  Cpu,
  GitBranch,
  Info,
  Loader2,
  Network,
  RotateCw,
} from 'lucide-react'

import {
  getApiErrorResponse,
  getApiErrorMessage,
  processCircuitGraph,
  type CircuitGraphNode,
  type CircuitGraphResponse,
} from '../../services/api'
import { logExecutionEvent } from '../../services/executionLog'
import { GateShape } from './GateShape'
import type { CircuitNode } from './CircuitAnalyzer'

interface CircuitGraphViewerProps {
  circuitId: string
  circuitFilename: string | null
  onGraphLoaded: (graph: CircuitGraphResponse['graph'] | null) => void
  onSelectionChange: (node: CircuitNode | null) => void
}

interface PositionedNode {
  node: CircuitGraphNode
  x: number
  y: number
  incoming: string[]
}

function getNodeSelection(
  node: CircuitGraphNode,
  graph: CircuitGraphResponse['graph'],
): CircuitNode {
  const inputs = graph.edges
    .filter((edge) => edge.target === node.id)
    .map((edge) => edge.signal || edge.source)

  return {
    id: node.id,
    name: node.label || node.id,
    type:
      node.kind === 'input'
        ? 'INPUT'
        : node.kind === 'output'
          ? 'OUTPUT'
          : node.kind === 'constant'
            ? 'CONSTANT'
            : node.gate_type || 'GATE',
    x: 0,
    y: 0,
    inputs,
    output: graph.outputs.includes(node.id) ? node.label || node.id : '',
    description:
      node.kind === 'input'
        ? 'Primary input from the uploaded circuit.'
        : node.kind === 'output'
          ? 'Primary output from the uploaded circuit.'
          : node.kind === 'constant'
            ? 'Constant value used by the synthesized logic.'
            : `${node.gate_type || 'Logic'} cell from the uploaded circuit.`,
  }
}

function getIncomingConnections(
  nodeId: string,
  graph: CircuitGraphResponse['graph'],
): string[] {
  return graph.edges
    .filter((edge) => edge.target === nodeId)
    .map((edge) => {
      const source = graph.nodes.find((node) => node.id === edge.source)
      const sourceLabel = source?.label || edge.source
      const signalLabel = edge.signal ? `${edge.signal}: ` : ''
      const ports = edge.source_port || edge.target_port
        ? ` (${edge.source_port || 'out'} -> ${edge.target_port || 'in'})`
        : ''
      return `${signalLabel}${sourceLabel}${ports}`
    })
}

function layoutNodes(graph: CircuitGraphResponse['graph']): {
  nodes: PositionedNode[]
  width: number
  height: number
} {
  const incomingByNode = new Map<string, string[]>()
  for (const edge of graph.edges) {
    const sources = incomingByNode.get(edge.target) || []
    sources.push(edge.source)
    incomingByNode.set(edge.target, sources)
  }

  const columnById = new Map<string, number>()
  for (const node of graph.nodes) {
    if (node.kind === 'input' || node.kind === 'constant') {
      columnById.set(node.id, 0)
    }
  }

  const gates = graph.nodes.filter((node) => node.kind === 'gate')
  for (let attempt = 0; attempt < gates.length; attempt += 1) {
    let updated = false

    for (const gate of gates) {
      if (columnById.has(gate.id)) continue
      const inputs = incomingByNode.get(gate.id) || []
      if (inputs.every((id) => columnById.has(id))) {
        const depth = inputs.length
          ? Math.max(...inputs.map((id) => columnById.get(id) || 0)) + 1
          : 1
        columnById.set(gate.id, depth)
        updated = true
      }
    }

    if (!updated) break
  }

  let deepestColumn = Math.max(0, ...columnById.values())
  for (const gate of gates) {
    if (!columnById.has(gate.id)) {
      columnById.set(gate.id, deepestColumn + 1)
    }
  }
  deepestColumn = Math.max(0, ...columnById.values())

  for (const output of graph.nodes.filter((node) => node.kind === 'output')) {
    const sources = incomingByNode.get(output.id) || []
    const sourceColumns = sources
      .map((id) => columnById.get(id))
      .filter((column): column is number => column !== undefined)
    columnById.set(
      output.id,
      sourceColumns.length ? Math.max(...sourceColumns) + 1 : deepestColumn + 1,
    )
  }
  deepestColumn = Math.max(0, ...columnById.values())

  const rowByColumn = new Map<number, number>()
  const nodes = graph.nodes.map((node) => {
    const column = columnById.get(node.id) || 0
    const row = rowByColumn.get(column) || 0
    rowByColumn.set(column, row + 1)
    return {
      node,
      x: 55 + column * 170,
      y: 28 + row * 100,
      incoming: incomingByNode.get(node.id) || [],
    }
  })

  const maxRows = Math.max(1, ...rowByColumn.values())
  return {
    nodes,
    width: Math.max(850, 220 + (deepestColumn + 1) * 170),
    height: Math.max(390, 55 + maxRows * 100),
  }
}

function CircuitGraphViewer({
  circuitId,
  circuitFilename,
  onGraphLoaded,
  onSelectionChange,
}: CircuitGraphViewerProps) {
  const [response, setResponse] = useState<CircuitGraphResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'hierarchy'>('overview')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setResponse(null)
    setSelectedNodeId(null)
    onGraphLoaded(null)
    onSelectionChange(null)

    logExecutionEvent(
      'info',
      'Graph processing',
      `Requesting a backend graph for ${circuitFilename || circuitId}.`,
    )
    processCircuitGraph(circuitId)
      .then((result) => {
        if (cancelled) return
        if (result.circuit_id !== circuitId) {
          throw new Error(
            `Graph response circuit ID mismatch: expected ${circuitId}, received ${result.circuit_id}`,
          )
        }
        if (!Array.isArray(result.graph.nodes) || !Array.isArray(result.graph.edges)) {
          throw new Error('Graph response is missing nodes or edges.')
        }
        logExecutionEvent(
          'success',
          'Graph processing',
          `${result.status}: ${result.filename} returned ${result.graph.nodes.length} nodes and ${result.graph.edges.length} edges. ${result.note}`,
          result,
        )
        setResponse(result)
        setSelectedNodeId(
          result.graph.nodes.find((node) => node.kind === 'gate')?.id ||
          result.graph.nodes[0]?.id ||
          null,
        )
        onGraphLoaded(result.graph)
      })
      .catch((requestError: unknown) => {
        if (cancelled) return
        const message = getApiErrorMessage(requestError)
        setError(message)
        logExecutionEvent(
          'error',
          'Graph processing',
          message,
          getApiErrorResponse(requestError),
        )
        onGraphLoaded(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [
    circuitId,
    circuitFilename,
    onGraphLoaded,
    onSelectionChange,
    retryCount,
  ])

  const layout = useMemo(
    () => response ? layoutNodes(response.graph) : null,
    [response],
  )

  const selectedNode = response?.graph.nodes.find(
    (node) => node.id === selectedNodeId,
  ) || null

  useEffect(() => {
    if (!response || !selectedNode) {
      onSelectionChange(null)
      return
    }

    onSelectionChange(getNodeSelection(selectedNode, response.graph))
  }, [response, selectedNode, onSelectionChange])

  const gateCount = response?.graph.nodes.filter(
    (node) => node.kind === 'gate',
  ).length || 0
  const inputCount = response
    ? response.graph.ports.filter((port) => port.direction === 'input').length ||
      response.graph.inputs.length
    : 0
  const outputCount = response
    ? response.graph.ports.filter((port) => port.direction === 'output').length ||
      response.graph.outputs.length
    : 0
  const statistics = response?.graph.statistics

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        minHeight: '420px',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '12px',
        color: '#b3c4d3',
        background: '#101b29',
      }}>
        <Loader2 size={26} className="animate-spin" />
        <span>Preparing the circuit graph from the backend...</span>
      </div>
    )
  }

  if (error || !response || !layout) {
    return (
      <div style={{
        display: 'flex',
        minHeight: '420px',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '12px',
        padding: '24px',
        color: '#d8e4ef',
        background: '#101b29',
        textAlign: 'center',
      }}>
        <Info size={26} color="#e7bd76" />
        <strong>Graph data is unavailable</strong>
        <span style={{ maxWidth: '520px', color: '#b3c4d3', fontSize: '12px' }}>
          {error || 'The backend returned no graph data.'}
          {' '}Uploaded file: {circuitFilename || 'unknown'} · Circuit ID: {circuitId}.
          {' '}Re-upload the circuit if its backend ID has expired.
        </span>
        <button
          type="button"
          onClick={() => setRetryCount((count) => count + 1)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '8px 12px',
            border: '1px solid #49627e',
            borderRadius: '5px',
            color: '#ffffff',
            background: '#263c56',
            cursor: 'pointer',
          }}
        >
          <RotateCw size={14} />
          Retry graph request
        </button>
      </div>
    )
  }

  const positionById = new Map(
    layout.nodes.map((positioned) => [positioned.node.id, positioned]),
  )

  return (
    <div style={{
      height: '100%',
      minHeight: '650px',
      display: 'flex',
      flexDirection: 'column',
      background: '#101b29',
      color: '#d8e4ef',
      overflow: 'auto',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '9px 16px',
        background: '#173328',
        borderBottom: '1px solid #32634f',
        color: '#8ed9b1',
        fontSize: '11px',
      }}>
        <Network size={14} />
        BACKEND GRAPH — Parsed connectivity from {response.filename}; no placement or AI inference performed.
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
        gap: '1px',
        background: '#29394b',
        borderBottom: '1px solid #29394b',
      }}>
        {[
          { label: 'LOGIC GATES', value: statistics?.gate_count ?? gateCount, icon: Cpu },
          {
            label: 'INPUT PORTS',
            value: statistics?.input_count ?? inputCount,
            detail: statistics ? `${statistics.input_bit_count} input bits` : undefined,
            icon: ArrowDownRight,
          },
          {
            label: 'OUTPUT PORTS',
            value: statistics?.output_count ?? outputCount,
            detail: statistics ? `${statistics.output_bit_count} output bits` : undefined,
            icon: Activity,
          },
          { label: 'INTERNAL SIGNALS', value: statistics?.signal_count ?? response.graph.internal_signals.length, icon: Network },
          { label: 'CONNECTIONS', value: statistics?.edge_count ?? response.graph.edge_count, icon: GitBranch },
        ].map((metric) => {
          const Icon = metric.icon
          return (
            <div key={metric.label} style={{ background: '#172638', padding: '15px 17px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#8ea5ba' }}>
                <span style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.7px' }}>
                  {metric.label}
                </span>
                <Icon size={15} />
              </div>
              <div style={{ fontSize: '23px', fontWeight: 700, marginTop: '7px', color: '#e7f1fa' }}>
                {metric.value}
              </div>
              {metric.detail && (
                <div style={{ marginTop: '4px', color: '#91a5b8', fontSize: '9px' }}>
                  {metric.detail}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) 265px',
        flex: 1,
        minHeight: '480px',
      }}>
        <div style={{
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid #29394b',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '13px 16px',
            borderBottom: '1px solid #29394b',
            gap: '10px',
            flexWrap: 'wrap',
          }}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#e0eaf3' }}>
                Circuit Schematic
              </div>
              <div style={{ fontSize: '10px', color: '#8399ae', marginTop: '4px' }}>
                {response.module_name
                  ? `Module ${response.module_name} · ${response.filename} · ${response.note}`
                  : `${response.filename} · ${response.note}`}
              </div>
            </div>
            <span style={{
              color: '#73c7a0',
              fontSize: '10px',
              border: '1px solid #32634f',
              borderRadius: '4px',
              padding: '5px 8px',
            }}>
              Circuit ID: {response.circuit_id}
            </span>
          </div>

          <div style={{
            flex: 1,
            minHeight: '380px',
            overflow: 'auto',
            backgroundColor: '#111e2c',
            backgroundImage: 'radial-gradient(#34475b 0.8px, transparent 0.8px)',
            backgroundSize: '20px 20px',
          }}>
            {response.graph.nodes.length === 0 ? (
              <div style={{ padding: '24px', color: '#b3c4d3', fontSize: '12px' }}>
                The backend graph contains no nodes.
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                style={{
                  width: '100%',
                  minWidth: `${layout.width}px`,
                  height: '100%',
                  minHeight: `${layout.height}px`,
                }}
                role="img"
                aria-label={`Backend circuit graph for ${response.filename}`}
              >
                {response.graph.edges.map((edge, index) => {
                  const source = positionById.get(edge.source)
                  const target = positionById.get(edge.target)
                  if (!source || !target) return null

                  const startX = source.x + 90
                  const startY = source.y + 32
                  const endX = target.x
                  const endY = target.y + 32
                  const middleX = (startX + endX) / 2

                  return (
                    <path
                      key={`${edge.source}-${edge.target}-${index}`}
                      d={`M ${startX} ${startY} H ${middleX} V ${endY} H ${endX}`}
                      fill="none"
                      stroke="#4e91b8"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {edge.signal && (
                        <title>
                          {`${edge.signal}: ${edge.source} -> ${edge.target}`}
                        </title>
                      )}
                    </path>
                  )
                })}

                {layout.nodes.map(({ node, x, y }) => {
                  const selected = selectedNodeId === node.id
                  const type = node.gate_type?.toUpperCase() || ''
                  const nodeLabel = node.label || node.id
                  const isKnownGate = [
                    'AND', 'NAND', 'OR', 'NOR', 'XOR', 'XNOR', 'NOT',
                  ].includes(type)
                  const isOutput = response.graph.outputs.includes(node.id)

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => setSelectedNodeId(node.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          setSelectedNodeId(node.id)
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`${node.kind} ${nodeLabel}${type ? ` ${type}` : ''}`}
                      style={{ cursor: 'pointer' }}
                    >
                      {selected && (
                        <rect
                          x="-9"
                          y="-8"
                          width="108"
                          height="82"
                          rx="8"
                          fill="#24415b"
                          opacity="0.65"
                          stroke="#62c6f0"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                        />
                      )}

                      {node.kind === 'input' ? (
                        <>
                          <rect
                            x="4"
                            y="10"
                            width="78"
                            height="44"
                            rx="5"
                            fill="#183b59"
                            stroke="#55b7e8"
                            strokeWidth="2"
                          />
                          <text
                            x="43"
                            y="27"
                            fill="#91a8bc"
                            fontSize="9"
                            textAnchor="middle"
                          >
                            INPUT
                          </text>
                          <text
                            x="43"
                            y="44"
                            fill="#e7f4fc"
                            fontSize="11"
                            textAnchor="middle"
                            fontWeight="700"
                          >
                            {nodeLabel}
                          </text>
                        </>
                      ) : node.kind === 'output' ? (
                        <>
                          <rect
                            x="4"
                            y="10"
                            width="78"
                            height="44"
                            rx="5"
                            fill="#173f3b"
                            stroke="#8ed9b1"
                            strokeWidth="2"
                          />
                          <text
                            x="43"
                            y="27"
                            fill="#9bc5b3"
                            fontSize="9"
                            textAnchor="middle"
                          >
                            OUTPUT
                          </text>
                          <text
                            x="43"
                            y="44"
                            fill="#e7f4fc"
                            fontSize="11"
                            textAnchor="middle"
                            fontWeight="700"
                          >
                            {nodeLabel}
                          </text>
                        </>
                      ) : node.kind === 'constant' ? (
                        <>
                          <circle
                            cx="43"
                            cy="32"
                            r="22"
                            fill="#493b22"
                            stroke="#e7bd76"
                            strokeWidth="2"
                          />
                          <text
                            x="43"
                            y="36"
                            fill="#ffe2a6"
                            fontSize="12"
                            textAnchor="middle"
                            fontWeight="700"
                          >
                            {nodeLabel}
                          </text>
                        </>
                      ) : (
                        <>
                          {isKnownGate ? (
                            <GateShape type={type} />
                          ) : (
                            <rect
                              x="0"
                              y="0"
                              width="90"
                              height="64"
                              rx="5"
                              fill="#183b59"
                              stroke="#55b7e8"
                              strokeWidth="2"
                            />
                          )}
                          <text
                            x="43"
                            y="29"
                            fill="#e7f4fc"
                            fontSize="10"
                            textAnchor="middle"
                            fontWeight="700"
                          >
                            {type || 'GATE'}
                          </text>
                          <text
                            x="43"
                            y="83"
                            fill={selected ? '#80d5fa' : '#91a8bc'}
                            fontSize="9"
                            textAnchor="middle"
                          >
                            {nodeLabel}
                          </text>
                        </>
                      )}

                      {isOutput && node.kind !== 'output' && (
                        <>
                          <circle cx="97" cy="32" r="4" fill="#8ed9b1" />
                          <text x="104" y="36" fill="#8ed9b1" fontSize="9">
                            OUTPUT
                          </text>
                        </>
                      )}
                    </g>
                  )
                })}
              </svg>
            )}
          </div>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '17px',
            padding: '11px 16px',
            borderTop: '1px solid #29394b',
            color: '#91a5b8',
            fontSize: '10px',
          }}>
            <span><span style={{ color: '#55b7e8' }}>■</span> Parsed input or logic gate</span>
            <span><span style={{ color: '#4e91b8' }}>━</span> Backend graph edge</span>
            <span><span style={{ color: '#8ed9b1' }}>●</span> Declared output</span>
            <span>Click a node to inspect</span>
          </div>
        </div>

        <aside style={{ background: '#172638', minWidth: 0 }}>
          <div style={{ display: 'flex', borderBottom: '1px solid #29394b' }}>
            {(['overview', 'hierarchy'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  flex: 1,
                  padding: '13px 5px',
                  border: 0,
                  borderBottom: activeTab === tab ? '2px solid #59b8e6' : '2px solid transparent',
                  background: 'transparent',
                  color: activeTab === tab ? '#e3f3ff' : '#8ea2b6',
                  fontSize: '11px',
                  cursor: 'pointer',
                }}
              >
                {tab === 'overview' ? 'Properties' : 'Nodes'}
              </button>
            ))}
          </div>

          {activeTab === 'overview' ? (
            <div style={{ padding: '16px' }}>
              <div style={{ color: '#829bb1', fontSize: '9px', fontWeight: 700, letterSpacing: '0.8px' }}>
                SELECTED COMPONENT
              </div>
              {selectedNode ? (
                <>
                  <div style={{ color: '#e2edf6', fontSize: '16px', fontWeight: 700, marginTop: '9px', overflowWrap: 'anywhere' }}>
                    {selectedNode.label || selectedNode.id}
                  </div>
                  <div style={{
                    display: 'inline-block',
                    marginTop: '8px',
                    padding: '4px 7px',
                    background: '#203f59',
                    color: '#83cbed',
                    borderRadius: '4px',
                    fontSize: '10px',
                  }}>
                    {selectedNode.kind === 'input'
                      ? 'PRIMARY INPUT'
                      : selectedNode.kind === 'output'
                        ? 'PRIMARY OUTPUT'
                        : selectedNode.kind === 'constant'
                          ? 'CONSTANT'
                          : `${selectedNode.gate_type || 'LOGIC'} GATE`}
                  </div>

                  <div style={{ borderTop: '1px solid #304256', margin: '17px 0' }} />
                  <div style={{ color: '#829bb1', fontSize: '9px', fontWeight: 700, letterSpacing: '0.8px', marginBottom: '12px' }}>
                    CONNECTIVITY
                  </div>
                  <div style={{ marginBottom: '14px' }}>
                    <div style={{ color: '#8197ab', fontSize: '10px' }}>Incoming nets</div>
                    <div style={{ color: '#d8e6f1', fontSize: '12px', marginTop: '4px', overflowWrap: 'anywhere' }}>
                      {selectedNodeId
                        ? (getIncomingConnections(
                            selectedNodeId,
                            response.graph,
                          ).join(', ') || 'None')
                        : 'None'}
                    </div>
                  </div>
                  <div style={{ marginBottom: '14px' }}>
                    <div style={{ color: '#8197ab', fontSize: '10px' }}>Declared output</div>
                    <div style={{ color: '#d8e6f1', fontSize: '12px', marginTop: '4px' }}>
                      {response.graph.outputs.includes(selectedNode.id) ? 'Yes' : 'No'}
                    </div>
                  </div>
                </>
              ) : (
                <p style={{ color: '#b3c4d3', fontSize: '11px' }}>Select a graph node to inspect it.</p>
              )}

              <div style={{ borderTop: '1px solid #304256', margin: '15px 0' }} />
              <div style={{ color: '#829bb1', fontSize: '9px', fontWeight: 700, letterSpacing: '0.8px', marginBottom: '9px' }}>
                GRAPH SOURCE
              </div>
              <p style={{ color: '#b3c4d3', fontSize: '11px', lineHeight: 1.7, margin: 0, overflowWrap: 'anywhere' }}>
                Parsed from {response.filename}
                {response.module_name ? ` (module ${response.module_name})` : ''}.
                {' '}This graph contains {response.graph.node_count} nodes,
                {' '}{response.graph.edge_count} edges, and
                {' '}{response.graph.internal_signals.length} internal signals.
              </p>
            </div>
          ) : (
            <div style={{ padding: '12px', maxHeight: '540px', overflow: 'auto' }}>
              {response.graph.nodes.map((node) => (
                <button
                  key={node.id}
                  onClick={() => {
                    setSelectedNodeId(node.id)
                    setActiveTab('overview')
                  }}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    padding: '9px',
                    marginBottom: '5px',
                    border: selectedNodeId === node.id ? '1px solid #4b8cb3' : '1px solid transparent',
                    borderRadius: '5px',
                    background: selectedNodeId === node.id ? '#203c55' : 'transparent',
                    color: '#c5d6e4',
                    fontSize: '11px',
                    cursor: 'pointer',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {node.kind === 'gate'
                    ? `${node.gate_type || 'GATE'} · `
                    : `${node.kind.toUpperCase()} · `}
                  {node.label || node.id}
                </button>
              ))}
              {response.graph.internal_signals.length > 0 && (
                <>
                  <div style={{
                    margin: '14px 0 8px',
                    color: '#829bb1',
                    fontSize: '9px',
                    fontWeight: 700,
                    letterSpacing: '0.8px',
                  }}>
                    INTERNAL SIGNALS ({response.graph.internal_signals.length})
                  </div>
                  {response.graph.internal_signals.map((signal) => (
                    <div
                      key={signal}
                      style={{
                        padding: '7px 9px',
                        color: '#a8bdd0',
                        fontSize: '10px',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {signal}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

export default CircuitGraphViewer
