
import { useEffect, useState } from 'react'
import {
  FolderOpen,
  FileCode2,
  Network,
  Grid3X3,
  Cpu,
  BrainCircuit,
  SlidersHorizontal,
  ChartNoAxesCombined,
  FileBarChart,
  Upload,
  CheckCircle2,
  Clock3,
  ArrowRight,
  FileText,
} from 'lucide-react'

import {
  getProjectFiles,
  type ProjectFile,
} from '../../services/projectStorage'

import { physicalDesignDemo } from '../../data/demo/physicalDesignDemo'
import PhysicalDesignView from '../floorplan/PhysicalDesignView'
import NetlistEditor from '../netlist/NetlistEditor'
import CircuitAnalyzer, {
  type CircuitNode,
} from '../analyzer/CircuitAnalyzer'

interface ChipCanvasProps {
  activeModule: string
  projectId: string
  projectName: string
  onModuleChange: (module: string) => void
  circuitDemoCompleted: boolean
  onCircuitSelectionChange: (node: CircuitNode) => void
}

const workflow = [
  { name: 'Netlist Editor', label: 'RTL / Netlist Input', icon: FileCode2 },
  { name: 'Circuit Analyzer', label: 'Circuit Analysis', icon: Network },
  { name: 'Floorplan Viewer', label: 'Floorplanning', icon: Grid3X3 },
  { name: 'Placement Engine', label: 'Placement', icon: Cpu },
  { name: 'GNN Engine', label: 'GNN Analysis', icon: BrainCircuit },
  { name: 'Multi-Objective Optimizer', label: 'Optimization', icon: SlidersHorizontal },
  { name: 'Results & Explainability', label: 'Results', icon: ChartNoAxesCombined },
]

const moduleContent: Record<
  string,
  {
    subtitle: string
    heading: string
    description: string
    instruction: string
    icon: typeof FolderOpen
  }
> = {
  'Netlist Editor': {
    subtitle: 'RTL and Netlist Workspace',
    heading: 'Netlist Editor',
    description: 'Inspect and manage Verilog source files and synthesized netlists.',
    instruction: 'Upload a Verilog or netlist file to begin.',
    icon: FileCode2,
  },
  'Circuit Analyzer': {
    subtitle: 'Graph and Connectivity Analysis',
    heading: 'Circuit Analyzer',
    description: 'Examine circuit nodes, edges, connectivity and graph structure.',
    instruction: 'Load a netlist before starting circuit analysis.',
    icon: Network,
  },
  'Floorplan Viewer': {
    subtitle: 'Physical Design Workspace',
    heading: 'Chip Layout Canvas',
    description: 'View and interact with the chip floorplan and placement visualization.',
    instruction: 'No floorplan is loaded.',
    icon: Grid3X3,
  },
  'Placement Engine': {
    subtitle: 'Placement Generation Workspace',
    heading: 'Placement Engine',
    description: 'Generate and inspect placement configurations for circuit components.',
    instruction: 'Load a design to prepare a placement run.',
    icon: Cpu,
  },
  'GNN Engine': {
    subtitle: 'Graph Neural Network Analysis',
    heading: 'GNN Engine',
    description: 'Use graph-based learning to evaluate circuit structure and placement characteristics.',
    instruction: 'Circuit graph data is required to begin.',
    icon: BrainCircuit,
  },
  'Multi-Objective Optimizer': {
    subtitle: 'Multi-Objective Optimization Workspace',
    heading: 'Multi-Objective Optimizer',
    description: 'Explore placement optimization across wirelength, congestion, timing, power and area.',
    instruction: 'Configure a design and optimization objectives to begin.',
    icon: SlidersHorizontal,
  },
  'Results & Explainability': {
    subtitle: 'Optimization Results and Model Insights',
    heading: 'Results & Explainability',
    description: 'Explore placement candidates, performance metrics and GNN explanations together.',
    instruction: 'Run the placement and optimization workflow to view results.',
    icon: ChartNoAxesCombined,
  },
  Reports: {
    subtitle: 'Analysis and Optimization Reports',
    heading: 'Reports',
    description: 'Review and export reports generated from design analysis and optimization.',
    instruction: 'Complete an analysis or optimization run first.',
    icon: FileBarChart,
  },
}

function DesignManagerDashboard({
  projectId,
  projectName,
  onModuleChange,
  circuitDemoCompleted,
}: {
  projectId: string
  projectName: string
  onModuleChange: (module: string) => void
  circuitDemoCompleted: boolean
}) {
  const [files, setFiles] = useState<ProjectFile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadProjectFiles() {
      setLoading(true)

      try {
        const savedFiles = await getProjectFiles(projectId)

        if (!cancelled) {
          setFiles(savedFiles)
        }
      } catch (error) {
        console.error('Unable to load project files:', error)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadProjectFiles()

    return () => {
      cancelled = true
    }
  }, [projectId])

  const hasNetlist = files.length > 0

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div style={{ padding: '24px', width: '100%', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap', marginBottom: '24px' }}>
        <div>
          <div style={{ color: '#72839a', fontSize: '11px', fontWeight: 700, letterSpacing: '1.2px', marginBottom: '7px' }}>
            PROJECT WORKSPACE
          </div>

          <h2 style={{ margin: 0, color: '#172b43', fontSize: '25px' }}>
            {projectName}
          </h2>

          <p style={{ color: '#718096', fontSize: '13px', margin: '7px 0 0' }}>
            Manage your chip design workflow from input to optimization.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onModuleChange('Netlist Editor')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            border: 0,
            borderRadius: '6px',
            background: '#245b91',
            color: '#fff',
            padding: '10px 15px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 600,
          }}
        >
          <Upload size={15} />
          Open Netlist Editor
        </button>
      </div>

      {/* Project summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginBottom: '25px' }}>
        <SummaryCard
          label="PROJECT TYPE"
          value="VLSI Design"
          icon={<Cpu size={19} />}
        />

        <SummaryCard
          label="DESIGN FILES"
          value={loading ? 'Loading...' : String(files.length)}
          icon={<FileCode2 size={19} />}
        />

        <SummaryCard
          label="NETLIST STATUS"
          value={loading ? 'Loading...' : hasNetlist ? 'Uploaded' : 'Not uploaded'}
          icon={<Network size={19} />}
        />

        <SummaryCard
          label="ANALYSIS STATUS"
          value={circuitDemoCompleted ? 'Demo Ready' : 'Pending'}
          icon={<Clock3 size={19} />}
        />
      </div>

      {/* Workflow */}
      <section style={{ background: '#fff', border: '1px solid #dce3eb', borderRadius: '9px', padding: '20px', marginBottom: '20px' }}>
        <div style={{ marginBottom: '17px' }}>
          <h3 style={{ color: '#1c3048', fontSize: '15px', margin: 0 }}>
            Design Workflow
          </h3>

          <p style={{ color: '#8290a1', fontSize: '12px', margin: '5px 0 0' }}>
            Follow each stage to complete the physical design process.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '10px' }}>
          {workflow.map((step, index) => {
            const Icon = step.icon

            const completed = index === 0 && hasNetlist

            const circuitReady =
              step.name === 'Circuit Analyzer' && circuitDemoCompleted

            const availableDemo =
              step.name === 'Floorplan Viewer' ||
              (step.name === 'Circuit Analyzer' && !circuitDemoCompleted)

            const status = circuitReady
              ? 'DEMO READY'
              : completed
                ? 'COMPLETE'
                : availableDemo
                  ? 'DEMO'
                  : 'PENDING'

            return (
              <button
                key={step.name}
                type="button"
                onClick={() => onModuleChange(step.name)}
                style={{
                  textAlign: 'left',
                  padding: '13px',
                  border: '1px solid #e0e6ed',
                  borderRadius: '7px',
                  background: '#f9fbfd',
                  cursor: 'pointer',
                  minHeight: '112px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <Icon size={19} color="#426b91" />

                  <span
                    style={{
                      fontSize: '10px',
                      color: completed || circuitReady
                        ? '#188451'
                        : availableDemo
                          ? '#a36b17'
                          : '#8794a3',
                      fontWeight: 600,
                    }}
                  >
                    {status}
                  </span>
                </div>

                <div style={{ color: '#263b53', fontSize: '12px', fontWeight: 650 }}>
                  {step.label}
                </div>

                <div style={{ color: '#8794a3', fontSize: '10px', marginTop: '5px' }}>
                  Stage {index + 1}
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Uploaded design files */}
      <section style={{ background: '#fff', border: '1px solid #dce3eb', borderRadius: '9px', padding: '20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
          <div>
            <h3 style={{ color: '#1c3048', fontSize: '15px', margin: 0 }}>
              Design Files
            </h3>

            <p style={{ color: '#8290a1', fontSize: '12px', margin: '5px 0 0' }}>
              Files currently stored in this project.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onModuleChange('Netlist Editor')}
            style={{ border: 0, background: 'transparent', color: '#28669f', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}
          >
            Manage files →
          </button>
        </div>

        {loading ? (
          <p style={{ color: '#718096', fontSize: '12px' }}>
            Loading project files...
          </p>
        ) : files.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '22px 10px', background: '#f8fafc', borderRadius: '7px' }}>
            <FileText size={26} color="#9aa8b7" />

            <p style={{ color: '#526579', fontSize: '13px', margin: '9px 0 5px' }}>
              No design files uploaded yet.
            </p>

            <button
              type="button"
              onClick={() => onModuleChange('Netlist Editor')}
              style={{ border: 0, background: 'transparent', color: '#28669f', cursor: 'pointer', fontSize: '12px' }}
            >
              Upload your first netlist
            </button>
          </div>
        ) : (
          <div>
            {files.map((file) => (
              <div
                key={file.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 10px',
                  borderTop: '1px solid #edf0f4',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <FileCode2 size={20} color="#3974a8" />

                  <div style={{ minWidth: 0 }}>
                    <div style={{ color: '#263b53', fontSize: '12px', fontWeight: 600, overflowWrap: 'anywhere' }}>
                      {file.name}
                    </div>

                    <div style={{ color: '#8a97a6', fontSize: '10px', marginTop: '3px' }}>
                      {file.type || 'Design file'} · {formatSize(file.size)}
                    </div>
                  </div>
                </div>

                <span style={{ color: '#188451', fontSize: '10px', whiteSpace: 'nowrap' }}>
                  <CheckCircle2 size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  Stored
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Next action */}
      <section style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '15px', background: '#eaf1f8', border: '1px solid #d4e1ee', borderRadius: '9px', padding: '18px 20px' }}>
        <div>
          <div style={{ color: '#315c83', fontSize: '11px', fontWeight: 700, marginBottom: '5px' }}>
            RECOMMENDED NEXT STEP
          </div>

          <div style={{ color: '#203b57', fontSize: '14px', fontWeight: 650 }}>
            {hasNetlist ? 'Proceed to Circuit Analyzer' : 'Upload your Verilog design'}
          </div>

          <p style={{ color: '#71869b', fontSize: '11px', margin: '5px 0 0' }}>
            {hasNetlist
              ? 'Your input file is stored. Circuit analysis has not been run yet.'
              : 'Start by adding a .v or .sv source file to your project.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onModuleChange(hasNetlist ? 'Circuit Analyzer' : 'Netlist Editor')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: '#245b91',
            color: '#fff',
            border: 0,
            borderRadius: '6px',
            padding: '10px 14px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 600,
          }}
        >
          {hasNetlist ? 'Next Module' : 'Upload Netlist'}
          <ArrowRight size={15} />
        </button>
      </section>
    </div>
  )
}

function SummaryCard({
  label,
  value,
  icon,
}: {
  label: string
  value: string
  icon: React.ReactNode
}) {
  return (
    <div style={{ background: '#fff', border: '1px solid #dce3eb', borderRadius: '8px', padding: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <span style={{ color: '#8492a3', fontSize: '10px', fontWeight: 700, letterSpacing: '0.5px' }}>
          {label}
        </span>

        <span style={{ color: '#52799f' }}>{icon}</span>
      </div>

      <div style={{ color: '#263b53', fontSize: '19px', fontWeight: 650 }}>
        {value}
      </div>
    </div>
  )
}

function ChipCanvas({
  activeModule,
  projectId,
  projectName,
  onModuleChange,
  circuitDemoCompleted,
  onCircuitSelectionChange,
}: ChipCanvasProps) {
  const isDesignManager = activeModule === 'Design Manager'
  const isFloorplan = activeModule === 'Floorplan Viewer'
  const isNetlist = activeModule === 'Netlist Editor'
  const isCircuitAnalyzer = activeModule === 'Circuit Analyzer'

  const content = moduleContent[activeModule] ?? {
    subtitle: 'Project Workspace',
    heading: activeModule,
    description: 'Work with this stage of the chip design process.',
    instruction: 'This module is not implemented yet.',
    icon: FolderOpen,
  }

  const ModuleIcon = content.icon

  return (
    <section className="chip-canvas">
      {!isDesignManager && (
        <div className="canvas-header">
          <div>
            <h3>{content.heading}</h3>
            <span>{content.subtitle}</span>
          </div>

          <div className="canvas-view-status">
            <span className="status-indicator" />

            {isFloorplan
              ? 'Illustrative demo layout'
              : isNetlist
                ? 'Project files'
                : isCircuitAnalyzer
                ? 'RTL source inspection'
                  : 'Implementation pending'}
          </div>
        </div>
      )}

      {isDesignManager ? (
        <div className="canvas-workspace" style={{ display: 'block', overflowY: 'auto' }}>
          <DesignManagerDashboard
            projectId={projectId}
            projectName={projectName}
            onModuleChange={onModuleChange}
            circuitDemoCompleted={circuitDemoCompleted}
          />
        </div>
      ) : (
        <>
          <div
          className="canvas-workspace"
          style={
            isCircuitAnalyzer
            ? {
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              height: '100%',
              overflow: 'hidden',
            }
            : undefined
            }
            >
            {isFloorplan ? (
              <PhysicalDesignView design={physicalDesignDemo} />
            ) : isNetlist ? (
              <NetlistEditor
              projectId={projectId}
              onContinue={() => onModuleChange('Circuit Analyzer')}
              />
            ) : isCircuitAnalyzer ? (
            <CircuitAnalyzer
            projectId={projectId}
            onSelectionChange={onCircuitSelectionChange}
            />
          ) : (
              <div className="canvas-empty-state">
                <div className="canvas-empty-icon">
                  <ModuleIcon size={36} strokeWidth={1.5} />
                </div>

                <h3>{content.heading}</h3>
                <p>{content.description}</p>
                <span>{content.instruction}</span>
              </div>
            )}
          </div>

          <div className="canvas-footer">
            <span>Module: {activeModule}</span>

            <span>
              {isFloorplan
                ? 'Source: Local Demo'
                : isNetlist
                  ? 'Source: Project Storage'
                  : isCircuitAnalyzer
                  ? 'Source: Project Storage'
                    : 'Status: Not implemented'}
            </span>

            <span>Workspace: Ready</span>
          </div>
        </>
      )}
    </section>
  )
}

export default ChipCanvas
