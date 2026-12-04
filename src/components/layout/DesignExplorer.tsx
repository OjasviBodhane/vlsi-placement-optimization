
import { useEffect, useState } from 'react'

import {
  FolderOpen,
  FileCode2,
  Network,
  Grid2X2,
  Cpu,
  BrainCircuit,
  SlidersHorizontal,
  ChartNoAxesCombined,
  FileBarChart,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'

import {
  getProjectFiles,
  type ProjectFile,
} from '../../services/projectStorage'

export const modules = [
  { name: 'Design Manager', icon: FolderOpen },
  { name: 'Netlist Editor', icon: FileCode2 },
  { name: 'Circuit Analyzer', icon: Network },
  { name: 'Floorplan Viewer', icon: Grid2X2 },
  { name: 'Placement Engine', icon: Cpu },
  { name: 'GNN Engine', icon: BrainCircuit },
  { name: 'Multi-Objective Optimizer', icon: SlidersHorizontal },
  { name: 'Results & Explainability', icon: ChartNoAxesCombined },
  { name: 'Reports', icon: FileBarChart },
]

interface DesignExplorerProps {
  activeModule: string
  onModuleChange: (module: string) => void
  activeProjectName: string
  projectId: string
}

const workspaceFolders = [
  { name: 'Netlists', icon: FileCode2 },
  { name: 'Circuit Graph', icon: Network },
  { name: 'Floorplan', icon: Grid2X2 },
  { name: 'Placement', icon: Cpu },
  { name: 'Results', icon: ChartNoAxesCombined },
  { name: 'Reports', icon: FileBarChart },
]

function DesignExplorer({
  activeModule,
  onModuleChange,
  activeProjectName,
  projectId,
}: DesignExplorerProps) {
  const [workspaceExpanded, setWorkspaceExpanded] = useState(true)
  const [selectedFolder, setSelectedFolder] = useState('Project')
  const [expandedFolders, setExpandedFolders] = useState<string[]>([])
  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>([])
  const [loadingFiles, setLoadingFiles] = useState(false)

  async function loadProjectFiles() {
    setLoadingFiles(true)

    try {
      const files = await getProjectFiles(projectId)
      setProjectFiles(files)
    } catch (error) {
      console.error('Unable to load workspace files:', error)
    } finally {
      setLoadingFiles(false)
    }
  }

  useEffect(() => {
    loadProjectFiles()

    function handleFilesUpdated() {
      loadProjectFiles()
    }

    window.addEventListener('project-files-updated', handleFilesUpdated)

    return () => {
      window.removeEventListener('project-files-updated', handleFilesUpdated)
    }
  }, [projectId])

  function toggleFolder(folderName: string) {
    setExpandedFolders((previous) =>
      previous.includes(folderName)
        ? previous.filter((name) => name !== folderName)
        : [...previous, folderName]
    )

    setSelectedFolder(folderName)

    // Refresh files when the Netlists folder is opened.
    if (folderName === 'Netlists') {
      loadProjectFiles()
    }
  }

  function openNetlist() {
    onModuleChange('Netlist Editor')
  }

  function getFilesForFolder(folderName: string) {
    if (folderName === 'Netlists') {
      return projectFiles
    }

    return []
  }

  return (
    <aside className="design-explorer">

      <div className="explorer-header">
        <span>DESIGN EXPLORER</span>
      </div>

      <div className="explorer-content">

        <button
          className="explorer-section-title"
          onClick={() => setWorkspaceExpanded(!workspaceExpanded)}
          type="button"
        >
          {workspaceExpanded
            ? <ChevronDown size={14} />
            : <ChevronRight size={14} />
          }
          <FolderOpen size={16} />
          <span>PROJECT WORKSPACE</span>
        </button>

        {workspaceExpanded && (
          <div className="explorer-tree">

            <button
              type="button"
              className={`tree-item ${selectedFolder === 'Project' ? 'selected' : ''}`}
              onClick={() => setSelectedFolder('Project')}
            >
              <ChevronDown size={14} />
              <FolderOpen size={15} />
              <span>{activeProjectName}</span>
            </button>

            <div className="tree-children">

              {workspaceFolders.map((item) => {
                const Icon = item.icon
                const isExpanded = expandedFolders.includes(item.name)
                const isSelected = selectedFolder === item.name
                const folderFiles = getFilesForFolder(item.name)

                return (
                  <div key={item.name}>
                    <button
                      type="button"
                      className={`tree-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => toggleFolder(item.name)}
                    >
                      {isExpanded
                        ? <ChevronDown size={14} />
                        : <ChevronRight size={14} />
                      }

                      <Icon size={15} />
                      <span>{item.name}</span>

                      {item.name === 'Netlists' && projectFiles.length > 0 && (
                        <span className="tree-file-count">
                          {projectFiles.length}
                        </span>
                      )}
                    </button>

                    {isExpanded && (
                      <div className="tree-children">
                        {item.name === 'Netlists' ? (
                          loadingFiles ? (
                            <div className="tree-empty-message">
                              Loading files...
                            </div>
                          ) : folderFiles.length > 0 ? (
                            folderFiles.map((file) => (
                              <button
                                key={file.id}
                                type="button"
                                className={`tree-item tree-file-item ${
                                  activeModule === 'Netlist Editor' ? 'file-active' : ''
                                }`}
                                onClick={openNetlist}
                                title={`Open ${file.name} in Netlist Editor`}
                              >
                                <span className="tree-file-indent" />
                                <FileCode2 size={14} />
                                <span>{file.name}</span>
                              </button>
                            ))
                          ) : (
                            <div className="tree-empty-message">
                              No netlist files yet
                            </div>
                          )
                        ) : (
                          <div className="tree-empty-message">
                            No files yet
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}

            </div>
          </div>
        )}

        <div className="explorer-divider" />

        <div className="explorer-section-title">
          <ChevronDown size={14} />
          <span>EDA MODULES</span>
        </div>

        <nav className="module-navigation">
          {modules.map((module) => {
            const Icon = module.icon
            const isActive = activeModule === module.name

            return (
              <button
                key={module.name}
                type="button"
                className={`module-link ${isActive ? 'active' : ''}`}
                onClick={() => onModuleChange(module.name)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{module.name}</span>
              </button>
            )
          })}
        </nav>

      </div>

      <div className="explorer-footer">
        <span>CHIP REPLACEMENT STUDIO</span>
        <span>EDA Workspace · v1.0</span>
      </div>

    </aside>
  )
}

export default DesignExplorer
