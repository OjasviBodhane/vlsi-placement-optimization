
import { useCallback, useEffect, useRef, useState } from 'react'
import { LogOut } from 'lucide-react'

import Topbar from './Topbar'
import EDAMenuBar from './EDAMenuBar'
import DesignExplorer from './DesignExplorer'
import ChipCanvas from './ChipCanvas'
import PropertiesPanel from './PropertiesPanel'
import ExecutionConsole from './ExecutionConsole'
import ProjectLauncher from '../project/ProjectLauncher'
import type { CircuitNode } from '../analyzer/CircuitAnalyzer'
import type { CircuitGraphResponse } from '../../services/api'

import {
  type Project,
  getActiveProject,
  saveProject,
  setActiveProjectId,
} from '../../services/projectStorage'
import type { ProjectHistoryAction } from '../../services/projectHistory'
import {
  logExecutionEvent,
  subscribeToExecutionLogs,
  type ExecutionLogEntry,
} from '../../services/executionLog'

interface MainLayoutProps {
  onLogout: () => void
}

function MainLayout({ onLogout }: MainLayoutProps) {
  const [selectedCircuitNode, setSelectedCircuitNode] =
    useState<CircuitNode | null>(null)

  const [activeCircuitId, setActiveCircuitId] = useState<string | null>(null)
  const [activeCircuitFilename, setActiveCircuitFilename] =
    useState<string | null>(null)
  const [circuitGraph, setCircuitGraph] =
    useState<CircuitGraphResponse['graph'] | null>(null)
  const circuitGraphReady = circuitGraph !== null

  const [activeModule, setActiveModule] = useState('Design Manager')

  const [activeProject, setActiveProject] = useState<Project | null>(
    () => getActiveProject()
  )

  const [showProperties, setShowProperties] = useState(false)
  const [showConsole, setShowConsole] = useState(false)
  const [executionLogs, setExecutionLogs] = useState<ExecutionLogEntry[]>([])
  const historyStacks = useRef<{
    undo: ProjectHistoryAction[]
    redo: ProjectHistoryAction[]
  }>({ undo: [], redo: [] })
  const historyBusyRef = useRef(false)
  const [historyStatus, setHistoryStatus] = useState({
    canUndo: false,
    canRedo: false,
    busy: false,
  })

  const refreshHistoryStatus = useCallback(
    (busy = historyBusyRef.current) => {
      setHistoryStatus({
        canUndo: historyStacks.current.undo.length > 0,
        canRedo: historyStacks.current.redo.length > 0,
        busy,
      })
    },
    [],
  )

  const clearHistory = useCallback(() => {
    historyStacks.current.undo = []
    historyStacks.current.redo = []
    historyBusyRef.current = false
    refreshHistoryStatus(false)
  }, [refreshHistoryStatus])

  const recordHistoryAction = useCallback(
    (action: ProjectHistoryAction) => {
      if (!activeProject || action.projectId !== activeProject.id) return
      historyStacks.current.undo.push(action)
      historyStacks.current.redo = []
      refreshHistoryStatus()
    },
    [activeProject, refreshHistoryStatus],
  )

  const runHistoryAction = useCallback(
    async (direction: 'undo' | 'redo') => {
      if (historyBusyRef.current) return

      const source = historyStacks.current[direction]
      const action = source[source.length - 1]
      if (!action) return

      historyBusyRef.current = true
      refreshHistoryStatus(true)
      try {
        await action[direction]()
        const actionIndex = source.lastIndexOf(action)
        if (actionIndex !== -1) source.splice(actionIndex, 1)
        historyStacks.current[direction === 'undo' ? 'redo' : 'undo'].push(action)
        logExecutionEvent(
          'success',
          direction === 'undo' ? 'Undo' : 'Redo',
          `${direction === 'undo' ? 'Undid' : 'Redid'}: ${action.label}`,
        )
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error)
        logExecutionEvent(
          'error',
          direction === 'undo' ? 'Undo' : 'Redo',
          `Could not ${direction} "${action.label}": ${detail}`,
        )
      } finally {
        historyBusyRef.current = false
        refreshHistoryStatus(false)
      }
    },
    [refreshHistoryStatus],
  )

  const handleUndo = useCallback(
    () => runHistoryAction('undo'),
    [runHistoryAction],
  )
  const handleRedo = useCallback(
    () => runHistoryAction('redo'),
    [runHistoryAction],
  )

  useEffect(() => subscribeToExecutionLogs((entry) => {
    setExecutionLogs((current) => [...current, entry])
  }), [])

  useEffect(() => {
    function handleHistoryShortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey)) return

      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select'))
      ) {
        return
      }

      if (event.key.toLowerCase() === 'z') {
        event.preventDefault()
        void (event.shiftKey ? handleRedo() : handleUndo())
      } else if (event.key.toLowerCase() === 'y') {
        event.preventDefault()
        void handleRedo()
      }
    }

    window.addEventListener('keydown', handleHistoryShortcut)
    return () => window.removeEventListener('keydown', handleHistoryShortcut)
  }, [handleRedo, handleUndo])

  // Handle module navigation
  function handleModuleChange(module: string) {
    setActiveModule(module)
  }

  // Receive selected gate information from Circuit Analyzer
  const handleCircuitSelectionChange = useCallback((node: CircuitNode | null) => {
    setSelectedCircuitNode(node)
  }, [])

  const handleCircuitSelected = useCallback((
    circuitId: string | null,
    filename: string | null = null,
  ) => {
    console.log('[Circuit State] selected', { circuitId, filename })
    setActiveCircuitId(circuitId)
    setActiveCircuitFilename(filename)
    setCircuitGraph(null)
    setSelectedCircuitNode(null)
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
    clearHistory()
    setActiveProjectId(project.id)
    setActiveProject(project)
    setActiveModule('Design Manager')
    setActiveCircuitId(null)
    setActiveCircuitFilename(null)
    setCircuitGraph(null)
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
    clearHistory()
    setActiveProjectId(updatedProject.id)
    setActiveProject(updatedProject)
    setActiveModule('Design Manager')
    setActiveCircuitId(null)
    setActiveCircuitFilename(null)
    setCircuitGraph(null)
    setSelectedCircuitNode(null)
    setShowProperties(false)
    setShowConsole(false)
  }

  function returnToProjectManager() {
    clearHistory()
    setActiveProjectId(null)
    setActiveProject(null)
    setActiveModule('Design Manager')
    setActiveCircuitId(null)
    setActiveCircuitFilename(null)
    setCircuitGraph(null)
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

  if (!activeProject) {
    return (
      <>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '8px 18px',
            background: '#142235',
            borderBottom: '1px solid #30445d',
          }}
        >
          <button
            type="button"
            onClick={onLogout}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              background: '#263c56',
              color: '#ffffff',
              border: '1px solid #49627e',
              borderRadius: '5px',
              padding: '7px 12px',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            <LogOut size={14} /> Log out
          </button>
        </div>
        <ProjectLauncher
          onCreateProject={handleCreateProject}
          onOpenProject={handleOpenProject}
        />
      </>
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

        <div style={{ display: 'flex', gap: '8px' }}>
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
          <button
            type="button"
            onClick={onLogout}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              background: '#263c56',
              color: '#ffffff',
              border: '1px solid #49627e',
              borderRadius: '5px',
              padding: '7px 12px',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            <LogOut size={14} /> Log out
          </button>
        </div>
      </div>

      <Topbar />

      <EDAMenuBar
        onOpenProject={returnToProjectManager}
        onSave={handleSaveProject}
        onUndo={() => void handleUndo()}
        onRedo={() => void handleRedo()}
        canUndo={historyStatus.canUndo}
        canRedo={historyStatus.canRedo}
        historyBusy={historyStatus.busy}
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
          circuitId={activeCircuitId}
          circuitFilename={activeCircuitFilename}
          circuitGraphReady={circuitGraphReady}
          onCircuitSelected={handleCircuitSelected}
          onGraphLoaded={setCircuitGraph}
          onCircuitSelectionChange={handleCircuitSelectionChange}
          activeCircuitId={activeCircuitId}
          activeCircuitFilename={activeCircuitFilename}
          onHistoryAction={recordHistoryAction}
          historyBusy={historyStatus.busy}
        />

        {showProperties && (
  <PropertiesPanel
    activeModule={activeModule}
    circuitSelection={selectedCircuitNode}
    circuitId={activeCircuitId}
    circuitGraph={circuitGraph}
  />
)}
      </div>

      {/* Console appears only when requested */}
      {showConsole && (
        <ExecutionConsole
          logs={executionLogs}
          onClear={() => setExecutionLogs([])}
        />
      )}

    </div>
  )
}

export default MainLayout
