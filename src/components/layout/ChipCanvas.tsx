
import { useEffect, useState } from 'react'
import {
  FolderOpen,
  FileCode2,
  Network,
  Grid3X3,
  Cpu,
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
  getProjectFileType,
  type ProjectFile,
} from '../../services/projectStorage'

import ResultsExplainability from '../../features/results/ResultsExplainability'
import ProjectReport from '../../features/reports/ProjectReport'
import type { OptimizationResult } from '../../types/optimization'

import { physicalDesignDemo } from '../../data/demo/physicalDesignDemo'
import PhysicalDesignView from '../floorplan/PhysicalDesignView'
import NetlistEditor from '../netlist/NetlistEditor'
import CircuitAnalyzer, {
  type CircuitNode,
} from '../analyzer/CircuitAnalyzer'

import MultiObjectiveOptimizer from '../../features/optimization/MultiObjectiveOptimizer'

interface ChipCanvasProps {
  activeModule: string
  projectId: string
  projectName: string
  onModuleChange: (module: string) => void
  circuitDemoCompleted: boolean
  onCircuitSelectionChange: (node: CircuitNode) => void
}

const moduleContent: Record<
  string,
  {
    subtitle: string
    heading: string
    description: string
    instruction: string
    icon: typeof Cpu
  }
> = {
  'Design Manager': {
    subtitle: 'PROJECT OVERVIEW',
    heading: 'Design Workspace',
    description:
      'Manage your chip design project and access the complete placement optimization workflow.',
    instruction: 'Select a module from the Design Explorer to get started.',
    icon: Grid3X3,
  },

  'Netlist Editor': {
    subtitle: 'DESIGN INPUT',
    heading: 'Netlist Editor',
    description:
      'Upload and manage Verilog, SystemVerilog and supported netlist files for your project.',
    instruction: 'Upload a design file to continue with circuit analysis.',
    icon: FileCode2,
  },

  'Circuit Analyzer': {
    subtitle: 'CIRCUIT ANALYSIS',
    heading: 'Circuit Analyzer',
    description:
      'Inspect RTL source files and view the extracted circuit structure.',
    instruction: 'Select a source file to inspect its circuit structure.',
    icon: Network,
  },

  'Floorplan Viewer': {
    subtitle: 'PHYSICAL DESIGN',
    heading: 'Floorplan Viewer',
    description:
      'Explore the illustrative physical chip floorplan, including standard cells, macros, pins and routing.',
    instruction: 'Explore the physical design representation.',
    icon: Grid3X3,
  },

  'Multi-Objective Optimizer': {
    subtitle: 'OPTIMIZATION',
    heading: 'Multi-Objective Optimizer',
    description:
      'Explore the multi-objective optimization workflow for balancing wirelength, congestion, timing, power and area.',
    instruction: 'Optimization backend integration is pending.',
    icon: SlidersHorizontal,
  },

  'Results & Explainability': {
    subtitle: 'ANALYSIS RESULTS',
    heading: 'Results & Explainability',
    description:
      'Review the selected placement solution, optimization metrics and explanations.',
    instruction:
      'Run the Multi-Objective Optimizer and select a solution to view its results.',
    icon: ChartNoAxesCombined,
  },

  Reports: {
    subtitle: 'PROJECT REPORTS',
    heading: 'Reports',
    description:
      'Review optimization metrics, the selected placement solution and its explanation.',
    instruction:
      'Run the Multi-Objective Optimizer to generate a project report.',
    icon: FileBarChart,
  },
}

function ChipCanvas({
  activeModule,
  projectId,
  projectName,
  onModuleChange,
  circuitDemoCompleted,
  onCircuitSelectionChange,
}: ChipCanvasProps) {
  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>([])

  const [optimizationResult, setOptimizationResult] =
    useState<OptimizationResult | null>(null)

  useEffect(() => {
    let isMounted = true

    async function loadFiles() {
      try {
        const files = await getProjectFiles(projectId)

        if (isMounted) {
          setProjectFiles(files)
        }
      } catch (error) {
        console.error('Unable to load project files:', error)
      }
    }

    loadFiles()

    return () => {
      isMounted = false
    }
  }, [projectId])

  const isDesignManager = activeModule === 'Design Manager'
  const isFloorplan = activeModule === 'Floorplan Viewer'
  const isNetlist = activeModule === 'Netlist Editor'
  const isCircuitAnalyzer = activeModule === 'Circuit Analyzer'
  const isOptimizer = activeModule === 'Multi-Objective Optimizer'
  const isResults = activeModule === 'Results & Explainability'
  const isReports = activeModule === 'Reports'

  const currentModule = moduleContent[activeModule] ?? {
    subtitle: 'WORKSPACE',
    heading: activeModule,
    description: 'Explore this module in the Chip Replacement Studio.',
    instruction: 'Module implementation is pending.',
    icon: Cpu,
  }

  const ModuleIcon = currentModule.icon

  const netlistFiles = projectFiles.filter((file) =>
    /\.(v|sv|vh|vhd|vhdl|edf|net|blif)$/i.test(file.name),
  )

  const hasNetlist = netlistFiles.length > 0

  // Six main workflow modules
  const workflowModules = [
    {
      name: 'Netlist Editor',
      description: 'Upload RTL and netlist files',
      icon: FileCode2,
      status: hasNetlist ? 'Ready' : 'Pending',
    },
    {
      name: 'Circuit Analyzer',
      description: 'Inspect circuit structure',
      icon: Network,
      status: circuitDemoCompleted ? 'Demo Ready' : 'Pending',
    },
    {
      name: 'Floorplan Viewer',
      description: 'Explore chip floorplan',
      icon: Grid3X3,
      status: 'Demo Ready',
    },
    {
      name: 'Multi-Objective Optimizer',
      description: 'Optimize design objectives',
      icon: SlidersHorizontal,
      status: optimizationResult ? 'Demo Ready' : 'Pending',
    },
    {
      name: 'Results & Explainability',
      description: 'Review metrics and explanations',
      icon: ChartNoAxesCombined,
      status: optimizationResult ? 'Demo Ready' : 'Pending',
    },
    {
      name: 'Reports',
      description: 'View design reports',
      icon: FileBarChart,
      status: optimizationResult ? 'Demo Ready' : 'Pending',
    },
  ]

  return (
    <main className="chip-canvas">
      {/* Canvas Header */}
      <div className="canvas-header">
        <div className="canvas-breadcrumb">
          <span>{projectName}</span>
          <ArrowRight size={13} />
          <span className="canvas-breadcrumb-active">
            {activeModule}
          </span>
        </div>

        <div className="canvas-header-status">
          <span className="status-dot" />

          {isFloorplan
            ? 'Illustrative demo layout'
            : isNetlist
              ? 'Project files'
              : isCircuitAnalyzer
                ? 'RTL source inspection'
                : isOptimizer
                  ? 'Multi-objective optimization'
                  : isResults
                    ? optimizationResult
                      ? 'Optimization results available'
                      : 'Waiting for optimization'
                    : isReports
                      ? optimizationResult
                        ? 'Project report available'
                        : 'Waiting for optimization'
                      : isDesignManager
                        ? 'Project overview'
                        : 'Implementation pending'}
        </div>
      </div>

      {/* Main Workspace */}
      <div
        className={`canvas-workspace ${
          isOptimizer ? 'canvas-workspace-optimizer' : ''
        } ${
          isResults || isReports ? 'canvas-workspace-results' : ''
        }`}
        key={activeModule}
        style={
          isResults || isReports
            ? {
                display: 'flex',
                flexDirection: 'column',
                flex: '1 1 0%',
                height: 0,
                minHeight: 0,
                width: '100%',
                overflow: 'hidden',
                alignItems: 'stretch',
                justifyContent: 'flex-start',
                padding: 0,
              }
            : undefined
        }
      >
        {/* Floorplan Viewer */}
        {isFloorplan && (
          <PhysicalDesignView design={physicalDesignDemo} />
        )}

        {/* Multi-Objective Optimizer */}
        {isOptimizer && (
          <MultiObjectiveOptimizer
            onOptimizationResultChange={setOptimizationResult}
          />
        )}

        {/* Netlist Editor */}
        {isNetlist && (
          <NetlistEditor
            projectId={projectId}
            onContinue={() => onModuleChange('Circuit Analyzer')}
          />
        )}

        {/* Circuit Analyzer */}
        {isCircuitAnalyzer && (
          <CircuitAnalyzer
            projectId={projectId}
            onSelectionChange={onCircuitSelectionChange}
          />
        )}

        {/* Results & Explainability */}
        {isResults && (
          optimizationResult ? (
            <ResultsExplainability
              result={optimizationResult}
              design={physicalDesignDemo}
            />
          ) : (
            <div className="canvas-empty-state">
              <div className="canvas-empty-icon">
                <ChartNoAxesCombined size={30} />
              </div>

              <span className="module-eyebrow">
                OPTIMIZATION RESULTS
              </span>

              <h2>Results & Explainability</h2>

              <p>{currentModule.description}</p>

              <div className="canvas-pending-notice">
                <Clock3 size={16} />
                {currentModule.instruction}
              </div>

              <button
                type="button"
                onClick={() =>
                  onModuleChange('Multi-Objective Optimizer')
                }
              >
                Open Multi-Objective Optimizer
                <ArrowRight size={14} />
              </button>
            </div>
          )
        )}

        {/* Reports */}
        {isReports && (
          optimizationResult ? (
            <ProjectReport
              projectName={projectName}
              projectId={projectId}
              result={optimizationResult}
            />
          ) : (
            <div className="canvas-empty-state">
              <div className="canvas-empty-icon">
                <FileBarChart size={30} />
              </div>

              <span className="module-eyebrow">
                PROJECT REPORTS
              </span>

              <h2>Reports</h2>

              <p>
                Generate a project report containing optimization
                metrics, the selected solution and its explanation.
              </p>

              <div className="canvas-pending-notice">
                <Clock3 size={16} />
                {currentModule.instruction}
              </div>

              <button
                type="button"
                onClick={() =>
                  onModuleChange('Multi-Objective Optimizer')
                }
              >
                Open Multi-Objective Optimizer
                <ArrowRight size={14} />
              </button>
            </div>
          )
        )}

        {/* Design Manager */}
        {isDesignManager && (
          <div className="design-manager">
            {/* Dashboard Heading */}
            <div className="design-manager-heading">
              <div className="design-manager-icon">
                <Grid3X3 size={22} />
              </div>

              <div>
                <span className="module-eyebrow">
                  {currentModule.subtitle}
                </span>

                <h2>{currentModule.heading}</h2>

                <p>{currentModule.description}</p>
              </div>
            </div>

            {/* Project Summary */}
            <div className="design-manager-summary">
              <div className="design-summary-card">
                <Cpu size={20} />
                <span>Project Type</span>
                <strong>VLSI Design</strong>
              </div>

              <div className="design-summary-card">
                <FolderOpen size={20} />
                <span>Design Files</span>
                <strong>{projectFiles.length}</strong>
              </div>

              <div className="design-summary-card">
                <FileCode2 size={20} />
                <span>Netlist Status</span>
                <strong>{hasNetlist ? 'Uploaded' : 'Pending'}</strong>
              </div>

              <div className="design-summary-card">
                <CheckCircle2 size={20} />
                <span>Analysis Status</span>
                <strong>
                  {circuitDemoCompleted ? 'Demo Ready' : 'Not Started'}
                </strong>
              </div>
            </div>

            {/* Design Workflow */}
            <section className="design-workflow-section">
              <div className="design-section-heading">
                <div>
                  <span className="module-eyebrow">WORKFLOW</span>
                  <h3>Design Workflow</h3>
                </div>

                <span className="workflow-count">
                  {workflowModules.length} Modules
                </span>
              </div>

              <div className="design-workflow-grid">
                {workflowModules.map((item) => {
                  const Icon = item.icon

                  return (
                    <button
                      type="button"
                      className="workflow-module-card"
                      key={item.name}
                      onClick={() => onModuleChange(item.name)}
                    >
                      <div className="workflow-module-icon">
                        <Icon size={19} />
                      </div>

                      <div className="workflow-module-content">
                        <strong>{item.name}</strong>
                        <span>{item.description}</span>
                      </div>

                      <div className="workflow-module-status">
                        <span
                          className={
                            item.status === 'Pending'
                              ? 'workflow-status-pending'
                              : 'workflow-status-ready'
                          }
                        >
                          {item.status}
                        </span>

                        <ArrowRight size={15} />
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>

            {/* Recent Project Files */}
            <section className="design-files-section">
              <div className="design-section-heading">
                <div>
                  <span className="module-eyebrow">PROJECT STORAGE</span>
                  <h3>Recent Design Files</h3>
                </div>

                <button
                  type="button"
                  className="design-upload-button"
                  onClick={() => onModuleChange('Netlist Editor')}
                >
                  <Upload size={15} />
                  Upload Design
                </button>
              </div>

              {projectFiles.length > 0 ? (
                <div className="design-file-list">
                  {projectFiles.slice(0, 5).map((file) => (
                    <div className="design-file-row" key={file.id}>
                      <div className="design-file-icon">
                        <FileText size={17} />
                      </div>

                      <div className="design-file-info">
                        <strong>{file.name}</strong>
                        <span>
                          {getProjectFileType(file.name, file.type)}
                        </span>
                      </div>

                      <span className="design-file-status">
                        <CheckCircle2 size={14} />
                        Saved
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="design-empty-files">
                  <FolderOpen size={25} />

                  <strong>No design files uploaded</strong>

                  <span>
                    Upload a Verilog or supported netlist file to begin.
                  </span>

                  <button
                    type="button"
                    onClick={() => onModuleChange('Netlist Editor')}
                  >
                    Open Netlist Editor
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {/* Other Modules */}
        {!isDesignManager &&
          !isFloorplan &&
          !isNetlist &&
          !isCircuitAnalyzer &&
          !isOptimizer &&
          !isResults &&
          !isReports && (
            <div className="canvas-empty-state">
              <div className="canvas-empty-icon">
                <ModuleIcon size={30} />
              </div>

              <span className="module-eyebrow">
                {currentModule.subtitle}
              </span>

              <h2>{currentModule.heading}</h2>

              <p>{currentModule.description}</p>

              <div className="canvas-pending-notice">
                <Clock3 size={16} />
                {currentModule.instruction}
              </div>

              <div className="canvas-empty-note">
                <span className="status-dot" />
                Frontend workspace
              </div>
            </div>
          )}
      </div>

      {/* Canvas Footer */}
      <div className="canvas-footer">
        <div className="canvas-footer-left">
          <span className="canvas-footer-indicator" />

          {isFloorplan
            ? 'Source: Local Demo'
            : isNetlist
              ? 'Source: Project Storage'
              : isCircuitAnalyzer
                ? 'Source: Project Storage'
                : isOptimizer
                  ? 'Source: Frontend Demo Data'
                  : isResults
                    ? optimizationResult
                      ? 'Source: Frontend Demo Data'
                      : 'Status: Awaiting optimization'
                    : isReports
                      ? optimizationResult
                        ? 'Source: Optimization Result'
                        : 'Status: Awaiting optimization'
                      : isDesignManager
                        ? 'Project Dashboard'
                        : 'Status: Not implemented'}
        </div>

        <div className="canvas-footer-right">
          {isFloorplan
            ? 'Physical design preview'
            : isNetlist
              ? `${projectFiles.length} project files`
              : isCircuitAnalyzer
                ? 'RTL inspection workspace'
                : isOptimizer
                  ? 'Illustrative optimization only'
                  : isResults
                    ? 'Optimization result preview'
                    : isReports
                      ? 'Project optimization report'
                      : 'Chip Replacement Studio'}
        </div>
      </div>
    </main>
  )
}

export default ChipCanvas
