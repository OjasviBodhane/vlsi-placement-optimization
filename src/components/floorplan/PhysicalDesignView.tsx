import { useEffect, useMemo, useState } from 'react'
import type { KeyboardEvent } from 'react'

import {
  getApiErrorResponse,
  getApiErrorMessage,
  getCircuitFloorplan,
  type CircuitFloorplanResponse,
} from '../../services/api'
import { logExecutionEvent } from '../../services/executionLog'

interface PhysicalDesignViewProps {
  circuitId: string | null
  circuitFilename: string | null
}

const cellColors: Record<string, string> = {
  AND: '#4f83cc',
  NAND: '#4f83cc',
  OR: '#328b91',
  NOR: '#328b91',
  XOR: '#b66c8a',
  XNOR: '#b66c8a',
  NOT: '#548c69',
  INV: '#548c69',
  MUX: '#c28b43',
  DFF: '#8b70bd',
  SDFF: '#8b70bd',
}

function getCellColor(type: string): string {
  const normalizedType = type.toUpperCase().replace(/[0-9_].*$/, '')
  return cellColors[type.toUpperCase()] ?? cellColors[normalizedType] ?? '#64748b'
}

function PhysicalDesignView({
  circuitId,
  circuitFilename,
}: PhysicalDesignViewProps) {
  const [design, setDesign] = useState<CircuitFloorplanResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)

  useEffect(() => {
    let cancelled = false
    setDesign(null)
    setError('')
    setSelectedCellId(null)
    setZoom(1)

    if (!circuitId) {
      setLoading(false)
      return
    }

    setLoading(true)
    logExecutionEvent(
      'info',
      'Floorplan',
      `Requesting the backend floorplan for ${circuitFilename ?? circuitId}.`,
    )
    getCircuitFloorplan(circuitId)
      .then((response) => {
        if (response.circuit_id !== circuitId) {
          throw new Error('The backend returned a floorplan for a different circuit.')
        }
        if (
          !Array.isArray(response.blocks) ||
          !Array.isArray(response.ports) ||
          !Array.isArray(response.connections) ||
          !response.floorplan
        ) {
          throw new Error('The backend returned an invalid floorplan response.')
        }
        if (!cancelled) {
          setDesign(response)
          logExecutionEvent(
            'success',
            'Floorplan',
            `${response.note} ${response.statistics.total_cells} cells and ${response.statistics.total_connections} connections returned.`,
            response,
          )
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setDesign(null)
          const message = getApiErrorMessage(requestError)
          setError(message)
          logExecutionEvent(
            'error',
            'Floorplan',
            message,
            getApiErrorResponse(requestError),
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [circuitId])

  const selectedCell = design?.blocks.find(
    (block) => block.id === selectedCellId,
  )

  const positions = useMemo(() => {
    const result = new Map<string, { x: number; y: number }>()
    if (!design) return result

    for (const block of design.blocks) {
      result.set(block.id, {
        x: block.x + block.width / 2,
        y: block.y + block.height / 2,
      })
    }
    for (const port of design.ports) {
      result.set(port.id, { x: port.x, y: port.y })
    }
    return result
  }, [design])

  if (loading) {
    return (
      <div className="physical-design-container" role="status">
        <strong>Generating initial floorplan</strong>
        <span>
          {circuitFilename ?? 'Selected circuit'} · Circuit ID: {circuitId}
        </span>
        <span>Reading synthesized cells and connectivity from the backend…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="physical-design-container" role="alert">
        <strong>Floorplan unavailable</strong>
        <span>{circuitFilename ?? 'Selected circuit'} · Circuit ID: {circuitId}</span>
        <span>{error}</span>
      </div>
    )
  }

  if (!circuitId) {
    return (
      <div className="physical-design-container" role="status">
        <strong>No circuit selected</strong>
        <span>Upload a Verilog .v or .sv file in Netlist Editor to generate its initial floorplan.</span>
      </div>
    )
  }

  if (!design) return null

  const { width, height } = design.floorplan
  const labelMargin = 36
  const verticalMargin = 12
  const viewWidth = width + labelMargin * 2
  const viewHeight = height + verticalMargin * 2
  const zoomedWidth = viewWidth / zoom
  const zoomedHeight = viewHeight / zoom
  const viewX = -labelMargin + (viewWidth - zoomedWidth) / 2
  const viewY = -verticalMargin + (viewHeight - zoomedHeight) / 2

  function selectCell(id: string) {
    setSelectedCellId(id)
  }

  function handleCellKeyDown(
    event: KeyboardEvent<SVGGElement>,
    id: string,
  ) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      selectCell(id)
    }
  }

  return (
    <div className="physical-design-container">
      <div className="physical-design-heading">
        <div>
          <strong>{design.module_name} · {design.filename}</strong>
          <span>
            Circuit ID: {design.circuit_id} · Initial placement in grid units
          </span>
        </div>
        <span className="physical-design-badge">
          DETERMINISTIC INITIAL PLACEMENT
        </span>
      </div>

      <p className="physical-design-note">{design.note}</p>

      <div className="physical-design-toolbar" aria-label="Floorplan view controls">
        <button
          type="button"
          className="physical-design-control-button"
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => setZoom((current) => Math.max(0.5, current / 1.25))}
        >
          −
        </button>
        <span aria-live="polite">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          className="physical-design-control-button"
          aria-label="Zoom in"
          title="Zoom in"
          onClick={() => setZoom((current) => Math.min(4, current * 1.25))}
        >
          +
        </button>
        <button
          type="button"
          className="physical-design-control-button"
          onClick={() => setZoom(1)}
        >
          Fit to screen
        </button>
        <button
          type="button"
          className="physical-design-control-button"
          onClick={() => {
            setZoom(1)
            setSelectedCellId(null)
          }}
        >
          Reset view
        </button>
      </div>

      <div className="physical-design-viewport">
        <svg
          className="physical-design-svg"
          viewBox={`${viewX} ${viewY} ${zoomedWidth} ${zoomedHeight}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`Initial floorplan for ${design.module_name}`}
        >
          <rect
            x="0"
            y="0"
            width={width}
            height={height}
            fill="#f1f4f8"
            stroke="#334155"
            strokeWidth="1.5"
          />

          {design.connections.map((connection) => {
            const source = positions.get(connection.source)
            const target = positions.get(connection.target)
            if (!source || !target) return null

            const middleX = (source.x + target.x) / 2
            return (
              <polyline
                key={connection.id}
                points={`${source.x},${source.y} ${middleX},${source.y} ${middleX},${target.y} ${target.x},${target.y}`}
                fill="none"
                stroke="#64748b"
                strokeWidth="0.7"
                strokeDasharray="2 1"
                opacity="0.75"
              >
                <title>
                  {connection.signal ?? 'Connection'}: {connection.source}
                  {connection.source_port ? `.${connection.source_port}` : ''}
                  {' → '}
                  {connection.target}
                  {connection.target_port ? `.${connection.target_port}` : ''}
                </title>
              </polyline>
            )
          })}

          {design.blocks.map((block) => (
            <g
              key={block.id}
              role="button"
              tabIndex={0}
              aria-label={`${block.name}, ${block.type}, x ${block.x}, y ${block.y}`}
              onClick={() => selectCell(block.id)}
              onKeyDown={(event) => handleCellKeyDown(event, block.id)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={block.x}
                y={block.y}
                width={block.width}
                height={block.height}
                rx="1.5"
                fill={getCellColor(block.type)}
                stroke={selectedCellId === block.id ? '#0f172a' : '#ffffff'}
                strokeWidth={selectedCellId === block.id ? 1.5 : 0.8}
              >
                <title>
                  {block.name} · {block.type} · x={block.x}, y={block.y}
                </title>
              </rect>
              <text
                x={block.x + block.width / 2}
                y={block.y + block.height / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#ffffff"
                fontSize="3.5"
                fontWeight="700"
                pointerEvents="none"
              >
                {block.type}
              </text>
            </g>
          ))}

          {design.ports.map((port) => (
            <g key={port.id}>
              <circle
                cx={port.x}
                cy={port.y}
                r="2.2"
                fill={port.direction === 'input' ? '#0d9488' : '#d97706'}
                stroke="#ffffff"
                strokeWidth="0.8"
              >
                <title>
                  {port.direction} port {port.port_name} · {port.name}
                </title>
              </circle>
              <text
                x={port.direction === 'input' ? -1 : width + 1}
                y={port.y}
                textAnchor={port.direction === 'input' ? 'end' : 'start'}
                dominantBaseline="middle"
                fill="#334155"
                fontSize="3.5"
              >
                {port.name}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="physical-design-legend">
        <span><i className="legend-standard" /> Synthesized logic cells</span>
        <span><i className="legend-input" /> Input ports</span>
        <span><i className="legend-output" /> Output ports</span>
        <span><i className="legend-routing" /> Netlist connections</span>
      </div>

      {selectedCell && (
        <div className="physical-design-selection" aria-live="polite">
          <strong>{selectedCell.name}</strong>
          <span>Type: {selectedCell.type}</span>
          <span>Position: ({selectedCell.x}, {selectedCell.y})</span>
          <span>Size: {selectedCell.width} × {selectedCell.height}</span>
        </div>
      )}

      {design.blocks.length === 0 && (
        <p className="physical-design-empty">
          This circuit has no placeable synthesized logic cells. No blocks were generated.
        </p>
      )}

      <div className="physical-design-footer">
        <span>Boundary: {width} × {height} grid units</span>
        <span>Cells: {design.statistics.total_cells}</span>
        <span>
          Ports: {design.statistics.total_ports} (
          {design.statistics.input_port_count} in, {design.statistics.output_port_count} out)
        </span>
        <span>Connections: {design.statistics.total_connections}</span>
      </div>
    </div>
  )
}

export default PhysicalDesignView
