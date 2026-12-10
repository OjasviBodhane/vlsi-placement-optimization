
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CircuitBoard,
  Cpu,
  FileCode2,
  FolderTree,
  Layers3,
  Network,
  ShieldCheck,
  Workflow,
  Zap,
} from 'lucide-react'

interface WelcomePageProps {
  onGetStarted: () => void
  onLogin: () => void
}

const features = [
  {
    icon: FileCode2,
    title: 'RTL Source Inspector',
    description: 'Inspect Verilog and SystemVerilog source files.',
    number: '01',
  },
  {
    icon: Network,
    title: 'Circuit Analyzer',
    description: 'Explore circuit structure and connectivity.',
    number: '02',
  },
  {
    icon: Layers3,
    title: 'Floorplan Viewer',
    description: 'Visualize chip floorplans and placement regions.',
    number: '03',
  },
  {
    icon: BrainCircuit,
    title: 'Optimization Framework',
    description: 'Optimization engine integration is planned; no AI optimization is performed yet.',
    number: '04',
  },
]

function WelcomePage({ onGetStarted, onLogin }: WelcomePageProps) {
  return (
    <div className="eda-welcome">
      <header className="eda-welcome-header">
        <div className="eda-welcome-brand">
          <div className="eda-welcome-brand-icon">
            <Cpu size={23} />
          </div>

          <div>
            <strong>CHIP PLACEMENT STUDIO</strong>
            <span>INTELLIGENT VLSI DESIGN PLATFORM</span>
          </div>
        </div>

        <nav className="eda-welcome-nav">
          <a href="#welcome-features">Capabilities</a>
          <a href="#welcome-workflow">Workflow</a>

          <button
            type="button"
            className="eda-welcome-login"
            onClick={onLogin}
          >
            Log In
          </button>

          <button
            type="button"
            className="eda-welcome-start"
            onClick={onGetStarted}
          >
            Get Started <ArrowRight size={16} />
          </button>
        </nav>
      </header>

      <main>
        <section className="eda-welcome-hero">
          <div className="eda-welcome-hero-grid" />

          <div className="eda-welcome-hero-content">
            <div className="eda-welcome-eyebrow">
              <span className="eda-welcome-live-dot" />
              VLSI PLACEMENT & DESIGN ENVIRONMENT
            </div>

            <h1>
              Intelligent Chip
              <br />
              <span>Placement Studio.</span>
            </h1>

            <p className="eda-welcome-description">
              Analyze circuit designs, explore physical layouts and work
              towards optimized VLSI placement through an integrated
              engineering workspace.
            </p>

            <div className="eda-welcome-actions">
              <button
                type="button"
                className="eda-welcome-primary"
                onClick={onGetStarted}
              >
                Launch Workspace <ArrowRight size={18} />
              </button>

              <button
                type="button"
                className="eda-welcome-secondary"
                onClick={onLogin}
              >
                Existing User? Log In
              </button>
            </div>

            <div className="eda-welcome-assurance">
              <ShieldCheck size={16} />
              <span>Integrated design, analysis and optimization workflow</span>
            </div>
          </div>

          <div className="eda-welcome-preview">
            <div className="eda-preview-window">
              <div className="eda-preview-titlebar">
                <div className="eda-preview-window-dots">
                  <span />
                  <span />
                  <span />
                </div>

                <span className="eda-preview-window-title">
                  PHYSICAL DESIGN VIEW
                </span>

                <span className="eda-preview-status">
                  <span />
                  DEMO
                </span>
              </div>

              <div className="eda-preview-body">
                <aside className="eda-preview-sidebar">
                  <div className="eda-preview-sidebar-heading">
                    <FolderTree size={14} />
                    DESIGN EXPLORER
                  </div>

                  <div className="eda-preview-tree-item active">
                    <CircuitBoard size={14} />
                    Design Manager
                  </div>

                  <div className="eda-preview-tree-item">
                    <FileCode2 size={14} />
                    Netlist Editor
                  </div>

                  <div className="eda-preview-tree-item">
                    <Network size={14} />
                    Circuit Analyzer
                  </div>

                  <div className="eda-preview-tree-item">
                    <Layers3 size={14} />
                    Floorplan
                  </div>

                  <div className="eda-preview-tree-item">
                    <BrainCircuit size={14} />
                    GNN Engine
                  </div>

                  <div className="eda-preview-tree-item">
                    <Activity size={14} />
                    Results
                  </div>
                </aside>

                <div className="eda-preview-canvas">
                  <div className="eda-preview-canvas-heading">
                    <div>
                      <strong>CHIP FLOORPLAN</strong>
                      <span>Illustrative placement canvas</span>
                    </div>
                    <span className="eda-preview-canvas-menu">•••</span>
                  </div>

                  <div className="eda-chip-canvas">
                    <div className="eda-chip-grid">
                      <div className="eda-chip-block block-a">
                        <Cpu size={17} />
                        <span>CORE</span>
                      </div>

                      <div className="eda-chip-block block-b">
                        <Network size={15} />
                        <span>LOGIC</span>
                      </div>

                      <div className="eda-chip-block block-c">
                        <Layers3 size={15} />
                        <span>MEMORY</span>
                      </div>

                      <div className="eda-chip-block block-d">
                        <Workflow size={15} />
                        <span>CONTROL</span>
                      </div>

                      <div className="eda-chip-block block-e">
                        <Zap size={15} />
                        <span>IO</span>
                      </div>

                      <div className="eda-chip-block block-f">
                        <Activity size={15} />
                        <span>DATA</span>
                      </div>
                    </div>

                    <div className="eda-chip-wire wire-one" />
                    <div className="eda-chip-wire wire-two" />
                    <div className="eda-chip-wire wire-three" />
                    <div className="eda-chip-wire wire-four" />
                  </div>

                  <div className="eda-preview-canvas-footer">
                    <span>GRID: ON</span>
                    <span>LAYERS: 06</span>
                    <span>VIEW: FIT</span>
                  </div>
                </div>
              </div>

              <div className="eda-preview-bottom">
                <span><Activity size={13} /> WORKSPACE PREVIEW</span>
                <span>FRONTEND DEMONSTRATION</span>
              </div>
            </div>

            <div className="eda-preview-floating-card">
              <div className="eda-preview-floating-icon">
                <BrainCircuit size={19} />
              </div>
              <div>
                <strong>Placement Optimization</strong>
                <span>Engine integration is planned</span>
              </div>
            </div>
          </div>
        </section>

        <section className="eda-welcome-workflow" id="welcome-workflow">
          <div className="eda-welcome-section-heading">
            <span>ENGINEERING WORKFLOW</span>
            <h2>From RTL design to placement insights</h2>
            <p>
              A connected environment for exploring each stage of the VLSI
              design workflow.
            </p>
          </div>

          <div className="eda-workflow-steps">
            <div className="eda-workflow-step">
              <span>01</span>
              <FileCode2 size={21} />
              <strong>Import Design</strong>
              <small>Load RTL and netlist files</small>
            </div>

            <ArrowRight className="eda-workflow-arrow" size={19} />

            <div className="eda-workflow-step">
              <span>02</span>
              <Network size={21} />
              <strong>Analyze Circuit</strong>
              <small>Inspect structure and connectivity</small>
            </div>

            <ArrowRight className="eda-workflow-arrow" size={19} />

            <div className="eda-workflow-step">
              <span>03</span>
              <Layers3 size={21} />
              <strong>Explore Placement</strong>
              <small>View physical design layout</small>
            </div>

            <ArrowRight className="eda-workflow-arrow" size={19} />

            <div className="eda-workflow-step">
              <span>04</span>
              <BrainCircuit size={21} />
              <strong>Optimize Design</strong>
              <small>Explore optimization results</small>
            </div>
          </div>
        </section>

        <section className="eda-welcome-features" id="welcome-features">
          <div className="eda-welcome-section-heading">
            <span>PLATFORM CAPABILITIES</span>
            <h2>Everything in one design environment</h2>
            <p>
              Access the major tools through one integrated VLSI workspace.
            </p>
          </div>

          <div className="eda-welcome-feature-grid">
            {features.map((feature) => {
              const FeatureIcon = feature.icon

              return (
                <article className="eda-welcome-feature" key={feature.number}>
                  <div className="eda-welcome-feature-top">
                    <div className="eda-welcome-feature-icon">
                      <FeatureIcon size={21} />
                    </div>
                    <span>{feature.number}</span>
                  </div>

                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </article>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="eda-welcome-footer">
        <div className="eda-welcome-footer-brand">
          <Cpu size={18} />
          <strong>CHIP PLACEMENT STUDIO</strong>
        </div>

        <span>
          VLSI Design and Placement Analysis Platform
        </span>

        <span>© 2026 VLSI Design Platform</span>
      </footer>
    </div>
  )
}

export default WelcomePage
