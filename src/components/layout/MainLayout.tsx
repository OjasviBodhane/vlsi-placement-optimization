
import { useCallback, useState } from 'react'

import Topbar from './Topbar'
import EDAMenuBar from './EDAMenuBar'
import DesignExplorer from './DesignExplorer'
import ChipCanvas from './ChipCanvas'
import PropertiesPanel from './PropertiesPanel'
import ExecutionConsole from './ExecutionConsole'
import ProjectLauncher from '../project/ProjectLauncher'
import type { CircuitNode } from '../analyzer/CircuitAnalyzer'

import {
  type Project,
  getActiveProject,
  saveProject,
  setActiveProjectId,
} from '../../services/projectStorage'

function MainLayout() {
  const [circuitDemoCompleted, setCircuitDemoCompleted] = useState(false)

  const [selectedCircuitNode, setSelectedCircuitNode] =
    useState<CircuitNode | null>(null)

  const [activeModule, setActiveModule] = useState('Design Manager')

  const [activeProject, setActiveProject] = useState<Project | null>(
    () => getActiveProject()
  )

  const [showProperties, setShowProperties] = useState(false)
  const [showConsole, setShowConsole] = useState(false)

  // Handle module navigation
  function handleModuleChange(module: string) {
    setActiveModule(module)

    if (module === 'Circuit Analyzer') {
      setCircuitDemoCompleted(true)
    }
  }

  // Receive selected gate information from Circuit Analyzer
  const handleCircuitSelectionChange = useCallback((node: CircuitNode) => {
    setSelectedCircuitNode(node)
  }, [])

  function handleCreateProject(name: string) {
    const now = new Date().toISOString()

    const project: Project = {
      id: crypto.randomUUID(),
      name,
      createdAt: now,
      lastOpened: now,
      designType: 'VLSI Design',
      status: 'Created',
    }

    saveProject(project)
    setActiveProjectId(project.id)
    setActiveProject(project)
    setActiveModule('Design Manager')
    setCircuitDemoCompleted(false)
    setSelectedCircuitNode(null)
    setShowProperties(false)
    setShowConsole(false)
  }

  function handleOpenProject(project: Project) {
    const updatedProject: Project = {
      ...project,
      lastOpened: new Date().toISOString(),
      status: 'In Progress',
    }

    saveProject(updatedProject)
    setActiveProjectId(updatedProject.id)
    setActiveProject(updatedProject)
    setActiveModule('Design Manager')
    setCircuitDemoCompleted(false)
    setSelectedCircuitNode(null)
    setShowProperties(false)
    setShowConsole(false)
  }

  function returnToProjectManager() {
    setActiveProjectId(null)
    setActiveProject(null)
    setActiveModule('Design Manager')
    setCircuitDemoCompleted(false)
    setSelectedCircuitNode(null)
    setShowProperties(false)
    setShowConsole(false)
  }

  function handleSaveProject() {
    if (!activeProject) return

    const updatedProject: Project = {
      ...activeProject,
      lastOpened: new Date().toISOString(),
      status: 'Saved',
    }

    saveProject(updatedProject)
    setActiveProject(updatedProject)
  }

  // Project Launcher shown when no project is active
  if (!activeProject) {
    return (
      <div className="project-launcher-scroll">
        <ProjectLauncher
          onCreateProject={handleCreateProject}
          onOpenProject={handleOpenProject}
        />
      </div>
    )
  }

  return (
    <div className="eda-application">

      {/* Active Project Information */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 18px',
          background: '#142235',
          borderBottom: '1px solid #30445d',
          color: '#ffffff',
        }}
      >
        <div>
          <span style={{ color: '#91a4ba', fontSize: '11px' }}>
            ACTIVE PROJECT
          </span>

          <strong style={{ marginLeft: '12px', fontSize: '13px' }}>
            {activeProject.name}
          </strong>
        </div>

        <button
          type="button"
          onClick={returnToProjectManager}
          style={{
            background: '#263c56',
            color: '#ffffff',
            border: '1px solid #49627e',
            borderRadius: '5px',
            padding: '7px 12px',
            cursor: 'pointer',
            fontSize: '12px',
          }}
        >
          ← Project Manager
        </button>
      </div>

      <Topbar />

      <EDAMenuBar
        onOpenProject={returnToProjectManager}
        onSave={handleSaveProject}
      />

      {/* Workspace panel controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '8px',
          padding: '7px 14px',
          background: '#edf1f5',
          borderBottom: '1px solid #d5dce5',
        }}
      >
        <button
          type="button"
          onClick={() => setShowProperties((value) => !value)}
          aria-pressed={showProperties}
          style={{
            padding: '6px 11px',
            borderRadius: '5px',
            border: '1px solid #bdc8d5',
            background: showProperties ? '#263c56' : '#ffffff',
            color: showProperties ? '#ffffff' : '#263c56',
            cursor: 'pointer',
            fontSize: '12px',
          }}
        >
          {showProperties ? 'Hide Properties' : 'Properties'}
        </button>

        <button
          type="button"
          onClick={() => setShowConsole((value) => !value)}
          aria-pressed={showConsole}
          style={{
            padding: '6px 11px',
            borderRadius: '5px',
            border: '1px solid #bdc8d5',
            background: showConsole ? '#263c56' : '#ffffff',
            color: showConsole ? '#ffffff' : '#263c56',
            cursor: 'pointer',
            fontSize: '12px',
          }}
        >
          {showConsole ? 'Hide Console' : 'Console'}
        </button>
      </div>

      {/* Main EDA Workspace */}
      <div className="eda-workspace">
        <DesignExplorer
          activeModule={activeModule}
          onModuleChange={handleModuleChange}
          activeProjectName={activeProject.name}
          projectId={activeProject.id}
        />

        <ChipCanvas
          activeModule={activeModule}
          projectId={activeProject.id}
          projectName={activeProject.name}
          onModuleChange={handleModuleChange}
          circuitDemoCompleted={circuitDemoCompleted}
          onCircuitSelectionChange={handleCircuitSelectionChange}
        />

        {showProperties && (
          <PropertiesPanel
            activeModule={activeModule}
            circuitSelection={selectedCircuitNode}
          />
        )}
      </div>

      {/* Console appears only when requested */}
      {showConsole && <ExecutionConsole />}

    </div>
  )
}

export default MainLayout
