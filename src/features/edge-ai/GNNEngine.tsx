
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  CircleDot,
  Cpu,
  Download,
  GitBranch,
  Layers3,
  Network,
  Play,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react'

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import './gnn-engine.css'

const trainingData = [
  { epoch: 0, accuracy: 32, loss: 1.95 },
  { epoch: 20, accuracy: 48, loss: 1.52 },
  { epoch: 40, accuracy: 61, loss: 1.18 },
  { epoch: 60, accuracy: 73, loss: 0.89 },
  { epoch: 80, accuracy: 81, loss: 0.67 },
  { epoch: 100, accuracy: 86, loss: 0.51 },
  { epoch: 120, accuracy: 89, loss: 0.39 },
  { epoch: 140, accuracy: 92, loss: 0.30 },
]

const gateData = [
  { name: 'AND', count: 24, color: '#38bdf8' },
  { name: 'OR', count: 18, color: '#a78bfa' },
  { name: 'NAND', count: 16, color: '#34d399' },
  { name: 'NOR', count: 12, color: '#fbbf24' },
  { name: 'XOR', count: 15, color: '#fb7185' },
  { name: 'NOT', count: 15, color: '#818cf8' },
]

const graphNodes = [
  { id: 'IN1', x: 55, y: 85, type: 'input' },
  { id: 'IN2', x: 55, y: 195, type: 'input' },
  { id: 'N1', x: 185, y: 85, type: 'AND' },
  { id: 'N2', x: 185, y: 195, type: 'XOR' },
  { id: 'N3', x: 325, y: 140, type: 'OR' },
  { id: 'OUT', x: 445, y: 140, type: 'output' },
]

const graphEdges = [
  [0, 2],
  [1, 2],
  [0, 3],
  [1, 3],
  [2, 4],
  [3, 4],
  [4, 5],
]

const nodeColors: Record<string, string> = {
  input: '#38bdf8',
  output: '#34d399',
  AND: '#a78bfa',
  XOR: '#fbbf24',
  OR: '#fb7185',
}

function CircuitGraph() {
  return (
    <svg
      className="gnn-circuit-svg"
      viewBox="0 0 510 280"
      role="img"
      aria-label="Illustrative circuit graph with input, gate and output nodes"
    >
      {graphEdges.map(([from, to], index) => {
        const source = graphNodes[from]
        const target = graphNodes[to]

        return (
          <line
            key={index}
            x1={source.x}
            y1={source.y}
            x2={target.x}
            y2={target.y}
            stroke="#526982"
            strokeWidth="2"
            opacity="0.8"
          />
        )
      })}

      {graphNodes.map((node) => (
        <g key={node.id}>
          <circle
            cx={node.x}
            cy={node.y}
            r="20"
            fill={nodeColors[node.type]}
            fillOpacity="0.17"
            stroke={nodeColors[node.type]}
            strokeWidth="2"
          />
          <circle
            cx={node.x}
            cy={node.y}
            r="5"
            fill={nodeColors[node.type]}
          />
          <text
            x={node.x}
            y={node.y + 36}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize="11"
          >
            {node.id}
          </text>
        </g>
      ))}
    </svg>
  )
}

function GNNEngine() {
  return (
    <div className="gnn-engine">
      {/* Page Header */}
      <div className="gnn-page-header">
        <div className="gnn-title-area">
          <div className="gnn-title-icon">
            <BrainCircuit size={25} />
          </div>

          <div>
            <span className="gnn-eyebrow">INTELLIGENT DESIGN ANALYSIS</span>
            <h1>GNN Engine</h1>
            <p>Graph Neural Network Processing & Explainability</p>
          </div>
        </div>

        <div className="gnn-header-actions">
          <span className="gnn-demo-badge">DEMO DATA</span>

          <button type="button" className="gnn-action-button">
            <Download size={15} />
            Export Results
          </button>

          <button type="button" className="gnn-run-button">
            <Play size={15} />
            Run Inference
          </button>
        </div>
      </div>

      {/* Model Status */}
      <section className="gnn-model-status">
        <div className="gnn-model-info">
          <div className="gnn-status-icon">
            <BrainCircuit size={20} />
          </div>

          <div>
            <span>MODEL CONFIGURATION</span>
            <strong>GraphSAGE Neural Network</strong>
            <small>Illustrative configuration · 2 GraphSAGE layers</small>
          </div>
        </div>

        <div className="gnn-status-divider" />

        <div className="gnn-status-item">
          <span>MODEL STATUS</span>
          <strong className="gnn-status-demo">
            <CircleDot size={12} />
            Demo Preview
          </strong>
        </div>

        <div className="gnn-status-item">
          <span>HIDDEN DIMENSION</span>
          <strong>32</strong>
        </div>

        <div className="gnn-status-item">
          <span>EMBEDDING SIZE</span>
          <strong>64</strong>
        </div>
      </section>

      {/* Metric Cards */}
      <section className="gnn-metrics-grid">
        <div className="gnn-metric-card">
          <div className="gnn-metric-top">
            <span>Graph Nodes</span>
            <Network size={19} />
          </div>
          <strong>100</strong>
          <small>Illustrative graph</small>
        </div>

        <div className="gnn-metric-card">
          <div className="gnn-metric-top">
            <span>Graph Edges</span>
            <GitBranch size={19} />
          </div>
          <strong>184</strong>
          <small>Illustrative connections</small>
        </div>

        <div className="gnn-metric-card">
          <div className="gnn-metric-top">
            <span>Gate Classes</span>
            <Cpu size={19} />
          </div>
          <strong>6</strong>
          <small>Supported demo classes</small>
        </div>

        <div className="gnn-metric-card">
          <div className="gnn-metric-top">
            <span>Training Epochs</span>
            <Activity size={19} />
          </div>
          <strong>140</strong>
          <small>Illustrative history</small>
        </div>
      </section>

      {/* Circuit Graph and Gate Classification */}
      <section className="gnn-main-grid">
        <div className="gnn-panel gnn-graph-panel">
          <div className="gnn-panel-heading">
            <div>
              <span className="gnn-eyebrow">GRAPH PROCESSING</span>
              <h3>Circuit Graph Visualization</h3>
            </div>
            <Network size={19} />
          </div>

          <div className="gnn-graph-container">
            <CircuitGraph />
          </div>

          <div className="gnn-graph-legend">
            {Object.entries(nodeColors).map(([name, color]) => (
              <span key={name}>
                <i style={{ background: color }} />
                {name}
              </span>
            ))}
          </div>

          <div className="gnn-description">
            <strong>What this graph shows</strong>
            <p>
              The circuit is represented as a graph. Each node represents
              an input, output, or logic gate, while each connecting line
              represents a signal connection. The GNN uses this structure
              to learn relationships between circuit components.
            </p>
          </div>
        </div>

        <div className="gnn-panel">
          <div className="gnn-panel-heading">
            <div>
              <span className="gnn-eyebrow">MODEL PREDICTIONS</span>
              <h3>Gate Classification</h3>
            </div>
            <Target size={19} />
          </div>

          <div className="gnn-gate-list">
            {gateData.map((gate) => (
              <div className="gnn-gate-row" key={gate.name}>
                <span
                  className="gnn-gate-color"
                  style={{ background: gate.color }}
                />
                <span className="gnn-gate-name">{gate.name}</span>
                <div className="gnn-gate-track">
                  <div
                    className="gnn-gate-fill"
                    style={{
                      width: `${gate.count}%`,
                      background: gate.color,
                    }}
                  />
                </div>
                <strong>{gate.count}%</strong>
              </div>
            ))}
          </div>

          <div className="gnn-insight-note">
            <Sparkles size={17} />
            <span>Illustrative gate classification distribution.</span>
          </div>

          <div className="gnn-description">
            <strong>What this chart shows</strong>
            <p>
              This chart displays an example distribution of logic-gate
              classes such as AND, OR, NAND, NOR, XOR, and NOT. In the
              integrated system, the classification output will come
              from the trained GNN model.
            </p>
          </div>
        </div>
      </section>

      {/* Training Charts */}
      <section className="gnn-main-grid">
        <div className="gnn-panel">
          <div className="gnn-panel-heading">
            <div>
              <span className="gnn-eyebrow">MODEL PERFORMANCE</span>
              <h3>Training Accuracy</h3>
            </div>
            <Activity size={19} />
          </div>

          <div className="gnn-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trainingData}>
                <defs>
                  <linearGradient
                    id="accuracyGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#26384d" strokeDasharray="3 3" />
                <XAxis dataKey="epoch" stroke="#8ba0b8" />
                <YAxis domain={[0, 100]} stroke="#8ba0b8" />
                <Tooltip
                  contentStyle={{
                    background: '#17283a',
                    border: '1px solid #38516b',
                    borderRadius: '6px',
                    color: '#e5edf7',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="accuracy"
                  name="Accuracy"
                  stroke="#38bdf8"
                  fill="url(#accuracyGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="gnn-description">
            <strong>What this chart shows</strong>
            <p>
              Training accuracy represents the percentage of training
              examples classified correctly by the model. The horizontal
              axis shows training epochs, and the vertical axis shows
              accuracy. The values shown here are illustrative, not
              measured results from a completed training run.
            </p>
          </div>
        </div>

        <div className="gnn-panel">
          <div className="gnn-panel-heading">
            <div>
              <span className="gnn-eyebrow">MODEL CONVERGENCE</span>
              <h3>Training Loss</h3>
            </div>
            <Zap size={19} />
          </div>

          <div className="gnn-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trainingData}>
                <CartesianGrid stroke="#26384d" strokeDasharray="3 3" />
                <XAxis dataKey="epoch" stroke="#8ba0b8" />
                <YAxis stroke="#8ba0b8" />
                <Tooltip
                  contentStyle={{
                    background: '#17283a',
                    border: '1px solid #38516b',
                    borderRadius: '6px',
                    color: '#e5edf7',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="loss"
                  name="Loss"
                  stroke="#a78bfa"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="gnn-description">
            <strong>What this chart shows</strong>
            <p>
              Training loss measures the model's prediction error during
              training. A decreasing loss generally indicates that the
              model is learning from the training data. These values are
              sample values for the dashboard preview.
            </p>
          </div>
        </div>
      </section>

      {/* Explainability and Embeddings */}
      <section className="gnn-main-grid">
        <div className="gnn-panel">
          <div className="gnn-panel-heading">
            <div>
              <span className="gnn-eyebrow">MODEL INTERPRETABILITY</span>
              <h3>GNN Explainer</h3>
            </div>
            <Sparkles size={19} />
          </div>

          <div className="gnn-explanation-content">
            <div className="gnn-explanation-visual">
              <BrainCircuit size={35} />
            </div>
            <div>
              <strong>Feature & Edge Importance</strong>
              <p>
                Identify influential circuit features and graph connections.
              </p>
            </div>
          </div>

          <div className="gnn-importance-row">
            <span>Node features</span>
            <div><i style={{ width: '85%' }} /></div>
            <strong>85%</strong>
          </div>

          <div className="gnn-importance-row">
            <span>Edge importance</span>
            <div><i style={{ width: '72%' }} /></div>
            <strong>72%</strong>
          </div>

          <div className="gnn-description">
            <strong>What this section shows</strong>
            <p>
              GNNExplainer helps identify which node features and graph
              connections influence a model prediction. The percentages
              above are placeholders; actual importance values will be
              displayed after explainability is connected to the model.
            </p>
          </div>
        </div>

        <div className="gnn-panel">
          <div className="gnn-panel-heading">
            <div>
              <span className="gnn-eyebrow">LEARNED REPRESENTATIONS</span>
              <h3>Node Embeddings</h3>
            </div>
            <Layers3 size={19} />
          </div>

          <div className="gnn-embedding-visual">
            {Array.from({ length: 49 }, (_, index) => (
              <span
                key={index}
                style={{
                  opacity: 0.35 + ((index * 7) % 10) / 15,
                  transform: `scale(${0.7 + ((index * 3) % 5) / 10})`,
                }}
              />
            ))}
          </div>

          <div className="gnn-embedding-info">
            <span>Embedding dimension</span>
            <strong>64</strong>
            <span>Visualization preview</span>
          </div>

          <div className="gnn-description">
            <strong>What this visualization shows</strong>
            <p>
              Node embeddings are numerical representations learned by
              a GNN. They capture information about a circuit component
              and its neighbouring connections. Similar representations
              can indicate similar learned patterns. This graphic is
              decorative demo data, not actual embedding coordinates.
            </p>
          </div>
        </div>
      </section>

      {/* Next Step */}
      <section className="gnn-next-step">
        <div className="gnn-next-icon">
          <CheckCircle2 size={22} />
        </div>
        <div>
          <strong>GNN Engine Dashboard Preview</strong>
          <p>
            Actual inference results will appear here after model integration.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent('chip-studio-open-module', {
                detail: { module: 'Placement Engine' },
              }),
            )
          }
        >
          Placement Engine
          <ArrowRight size={15} />
        </button>
      </section>

      <div className="gnn-disclaimer">
        <Activity size={13} />
        All displayed metrics and visualizations are illustrative demo data.
      </div>
    </div>
  )
}

export default GNNEngine
