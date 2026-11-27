
import { useEffect, useState } from 'react'
import {
  Activity,
  GitBranch,
  Network,
  Cpu,
  ArrowDownRight,
  Info,
  CheckCircle2,
} from 'lucide-react'

export interface CircuitNode {
  id: string
  name: string
  type: string
  x: number
  y: number
  inputs: string[]
  output: string
  description: string
}

const circuitNodes: CircuitNode[] = [
  {
    id: 'g1',
    name: 'AND Gate 1',
    type: 'AND',
    x: 155,
    y: 105,
    inputs: ['A', 'B'],
    output: 'n1',
    description: 'Performs logical AND operation on inputs A and B.',
  },
  {
    id: 'g2',
    name: 'OR Gate 1',
    type: 'OR',
    x: 155,
    y: 255,
    inputs: ['C', 'D'],
    output: 'n2',
    description: 'Performs logical OR operation on inputs C and D.',
  },
  {
    id: 'g3',
    name: 'XOR Gate 1',
    type: 'XOR',
    x: 390,
    y: 180,
    inputs: ['n1', 'n2'],
    output: 'n3',
    description: 'Combines the outputs of the AND and OR gates using XOR.',
  },
  {
    id: 'g4',
    name: 'NOT Gate 1',
    type: 'NOT',
    x: 625,
    y: 180,
    inputs: ['n3'],
    output: 'Y',
    description: 'Inverts the XOR gate output to generate final output Y.',
  },
]

const connections = [
  { from: 'A', to: 'g1', path: 'M 48 125 H 155' },
  { from: 'B', to: 'g1', path: 'M 48 165 H 110 V 145 H 155' },
  { from: 'C', to: 'g2', path: 'M 48 275 H 155' },
  { from: 'D', to: 'g2', path: 'M 48 315 H 110 V 295 H 155' },
  { from: 'g1', to: 'g3', path: 'M 245 145 H 300 V 200 H 390' },
  { from: 'g2', to: 'g3', path: 'M 245 295 H 300 V 240 H 390' },
  { from: 'g3', to: 'g4', path: 'M 480 220 H 625' },
  { from: 'g4', to: 'Y', path: 'M 715 220 H 785' },
]

function GateShape({ type }: { type: string }) {
  if (type === 'NOT') {
    return (
      <>
        <path d="M 0 0 L 0 64 L 65 32 Z" fill="#183b59" stroke="#55b7e8" strokeWidth="2" />
        <circle cx="72" cy="32" r="7" fill="#101e2d" stroke="#55b7e8" strokeWidth="2" />
      </>
    )
  }

  if (type === 'AND') {
    return (
      <path
        d="M 0 0 H 42 A 32 32 0 0 1 42 64 H 0 Z"
        fill="#183b59"
        stroke="#55b7e8"
        strokeWidth="2"
      />
    )
  }

  if (type === 'OR') {
    return (
      <path
        d="M 0 0 Q 28 32 0 64 Q 48 64 90 32 Q 48 0 0 0 Z"
        fill="#183b59"
        stroke="#55b7e8"
        strokeWidth="2"
      />
    )
  }

  return (
    <>
      <path
        d="M 8 0 Q 36 32 8 64 Q 56 64 90 32 Q 56 0 8 0 Z"
        fill="#183b59"
        stroke="#55b7e8"
        strokeWidth="2"
      />
      <path
        d="M 0 0 Q 28 32 0 64"
        fill="none"
        stroke="#55b7e8"
        strokeWidth="2"
      />
    </>
  )
}

interface CircuitAnalyzerProps {
  onSelectionChange?: (node: CircuitNode) => void
}

export default function CircuitAnalyzer({
  onSelectionChange,
}: CircuitAnalyzerProps) {
  const [selectedNode, setSelectedNode] = useState<CircuitNode>(circuitNodes[0])
  const [activeTab, setActiveTab] = useState<'overview' | 'hierarchy'>('overview')

  useEffect(() => {
    onSelectionChange?.(selectedNode)
}, [selectedNode, onSelectionChange])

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
      {/* Demo notice */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '9px 16px',
        background: '#332a19',
        borderBottom: '1px solid #69502b',
        color: '#e7bd76',
        fontSize: '11px',
      }}>
        <Info size={14} />
        DEMO DATA — Illustrative circuit visualization. Backend analysis is not connected.
      </div>

      {/* Metrics */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
        gap: '1px',
        background: '#29394b',
        borderBottom: '1px solid #29394b',
      }}>
        {[
          { label: 'LOGIC GATES', value: '4', icon: Cpu },
          { label: 'INPUT PORTS', value: '4', icon: ArrowDownRight },
          { label: 'OUTPUT PORTS', value: '1', icon: Activity },
          { label: 'CONNECTIONS', value: '8', icon: GitBranch },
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
            </div>
          )
        })}
      </div>

      {/* Main workspace */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) 265px',
        flex: 1,
        minHeight: '480px',
      }}>
        {/* Circuit canvas */}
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
                sample_top_module · Logic-level view
              </div>
            </div>
            <span style={{
              color: '#73c7a0',
              fontSize: '10px',
              border: '1px solid #32634f',
              borderRadius: '4px',
              padding: '5px 8px',
            }}>
              <CheckCircle2 size={11} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              Demo graph loaded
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
            <svg
              viewBox="0 0 850 390"
              style={{ width: '100%', minWidth: '700px', height: '100%', minHeight: '380px' }}
              role="img"
              aria-label="Illustrative logic circuit with four connected gates"
            >
              {/* Wires */}
              {connections.map((connection, index) => (
                <path
                  key={index}
                  d={connection.path}
                  fill="none"
                  stroke="#4e91b8"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {/* Input labels */}
              {[
                ['A', 30, 130],
                ['B', 30, 170],
                ['C', 30, 280],
                ['D', 30, 320],
              ].map(([label, x, y]) => (
                <text key={String(label)} x={Number(x)} y={Number(y)} fill="#a7c5dc" fontSize="13" fontWeight="600">
                  {label}
                </text>
              ))}

              {/* Gate nodes */}
              {circuitNodes.map((node) => {
                const selected = selectedNode.id === node.id
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedNode(node)}
                    style={{ cursor: 'pointer' }}
                  >
                    {selected && (
                      <rect
                        x="-10"
                        y="-24"
                        width="112"
                        height="110"
                        rx="8"
                        fill="#24415b"
                        opacity="0.65"
                        stroke="#62c6f0"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                      />
                    )}
                    <GateShape type={node.type} />
                    <text
                      x={node.type === 'NOT' ? 32 : 43}
                      y="36"
                      fill="#e7f4fc"
                      fontSize="12"
                      textAnchor="middle"
                      fontWeight="700"
                    >
                      {node.type}
                    </text>
                    <text
                      x="40"
                      y="83"
                      fill={selected ? '#80d5fa' : '#91a8bc'}
                      fontSize="10"
                      textAnchor="middle"
                    >
                      {node.id.toUpperCase()}
                    </text>
                  </g>
                )
              })}

              {/* Output label */}
              <text x="793" y="225" fill="#8ed9b1" fontSize="13" fontWeight="700">Y</text>
              <circle cx="785" cy="220" r="4" fill="#8ed9b1" />
            </svg>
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
            <span><span style={{ color: '#55b7e8' }}>●</span> Logic gate</span>
            <span><span style={{ color: '#4e91b8' }}>━</span> Signal connection</span>
            <span><span style={{ color: '#8ed9b1' }}>●</span> Output port</span>
            <span>Click a gate to inspect</span>
          </div>
        </div>

        {/* Right panel */}
        <aside style={{ background: '#172638', minWidth: 0 }}>
          <div style={{
            display: 'flex',
            borderBottom: '1px solid #29394b',
          }}>
            <button
              onClick={() => setActiveTab('overview')}
              style={{
                flex: 1,
                padding: '13px 5px',
                border: 0,
                borderBottom: activeTab === 'overview' ? '2px solid #59b8e6' : '2px solid transparent',
                background: 'transparent',
                color: activeTab === 'overview' ? '#e3f3ff' : '#8ea2b6',
                fontSize: '11px',
                cursor: 'pointer',
              }}
            >
              Properties
            </button>
            <button
              onClick={() => setActiveTab('hierarchy')}
              style={{
                flex: 1,
                padding: '13px 5px',
                border: 0,
                borderBottom: activeTab === 'hierarchy' ? '2px solid #59b8e6' : '2px solid transparent',
                background: 'transparent',
                color: activeTab === 'hierarchy' ? '#e3f3ff' : '#8ea2b6',
                fontSize: '11px',
                cursor: 'pointer',
              }}
            >
              Hierarchy
            </button>
          </div>

          {activeTab === 'overview' ? (
            <div style={{ padding: '16px' }}>
              <div style={{ color: '#829bb1', fontSize: '9px', fontWeight: 700, letterSpacing: '0.8px' }}>
                SELECTED COMPONENT
              </div>
              <div style={{ color: '#e2edf6', fontSize: '16px', fontWeight: 700, marginTop: '9px' }}>
                {selectedNode.name}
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
                {selectedNode.type} GATE
              </div>

              <div style={{ borderTop: '1px solid #304256', margin: '17px 0' }} />

              <div style={{ color: '#829bb1', fontSize: '9px', fontWeight: 700, letterSpacing: '0.8px', marginBottom: '12px' }}>
                COMPONENT DETAILS
              </div>

              {[
                ['Component ID', selectedNode.id.toUpperCase()],
                ['Gate Type', selectedNode.type],
                ['Input Signals', selectedNode.inputs.join(', ')],
                ['Output Signal', selectedNode.output],
              ].map(([label, value]) => (
                <div key={label} style={{ marginBottom: '14px' }}>
                  <div style={{ color: '#8197ab', fontSize: '10px' }}>{label}</div>
                  <div style={{ color: '#d8e6f1', fontSize: '12px', marginTop: '4px', overflowWrap: 'anywhere' }}>
                    {value}
                  </div>
                </div>
              ))}

              <div style={{ borderTop: '1px solid #304256', margin: '15px 0' }} />

              <div style={{ color: '#829bb1', fontSize: '9px', fontWeight: 700, letterSpacing: '0.8px', marginBottom: '9px' }}>
                FUNCTION
              </div>
              <p style={{ color: '#b3c4d3', fontSize: '11px', lineHeight: 1.7, margin: 0 }}>
                {selectedNode.description}
              </p>
            </div>
          ) : (
            <div style={{ padding: '16px' }}>
              <div style={{ color: '#829bb1', fontSize: '9px', fontWeight: 700, letterSpacing: '0.8px', marginBottom: '15px' }}>
                DESIGN HIERARCHY
              </div>
              <div style={{ color: '#e2edf6', fontSize: '12px', fontWeight: 700, marginBottom: '15px' }}>
                <Network size={14} style={{ verticalAlign: 'middle', marginRight: '7px', color: '#62bce7' }} />
                sample_top_module
              </div>
              {circuitNodes.map((node) => (
                <button
                  key={node.id}
                  onClick={() => {
                    setSelectedNode(node)
                    setActiveTab('overview')
                  }}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px',
                    marginBottom: '5px',
                    border: selectedNode.id === node.id ? '1px solid #4b8cb3' : '1px solid transparent',
                    borderRadius: '5px',
                    background: selectedNode.id === node.id ? '#203c55' : 'transparent',
                    color: '#c5d6e4',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  <Cpu size={12} style={{ verticalAlign: 'middle', marginRight: '7px', color: '#70bfe5' }} />
                  {node.name}
                </button>
              ))}
              <div style={{ marginTop: '17px', color: '#829bb1', fontSize: '10px', lineHeight: 1.6 }}>
                Illustrative module hierarchy for the sample circuit.
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Bottom analysis strip */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '9px',
        padding: '12px 16px',
        background: '#142333',
        borderTop: '1px solid #29394b',
        color: '#9db1c3',
        fontSize: '10px',
      }}>
        <Activity size={14} color="#69c99b" />
        <span>Connectivity overview:</span>
        <span style={{ color: '#75cda4' }}>4 gates connected</span>
        <span>·</span>
        <span>4 inputs</span>
        <span>·</span>
        <span>1 output</span>
        <span style={{ marginLeft: 'auto', color: '#d5ad69' }}>Illustrative values</span>
      </div>
    </div>
  )
}
