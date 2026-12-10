
import {
  FolderOpen,
  Save,
  Undo2,
  Redo2,
  Play,
} from 'lucide-react'

interface EDAMenuBarProps {
  onOpenProject: () => void
  onSave: () => void
  onUndo: () => void
  onRedo: () => void
  canUndo: boolean
  canRedo: boolean
  historyBusy: boolean
}

function EDAMenuBar({
  onOpenProject,
  onSave,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  historyBusy,
}: EDAMenuBarProps) {
  return (
    <section className="eda-menu-bar">
      <div className="eda-tool-row">

        <div className="eda-tool-group">
          <button
            type="button"
            className="eda-action-button"
            onClick={onOpenProject}
            title="Open an existing project"
          >
            <FolderOpen size={16} />
            <span>Open Project</span>
          </button>

          <button
            type="button"
            className="eda-action-button"
            onClick={onSave}
            title="Save current project information"
          >
            <Save size={16} />
            <span>Save</span>
          </button>
        </div>

        <div className="eda-tool-separator" />

        <div className="eda-tool-group">
          <button
            type="button"
            className="eda-icon-button"
            onClick={onUndo}
            title={canUndo ? 'Undo the last project file change' : 'Nothing to undo'}
            aria-label="Undo"
            disabled={!canUndo || historyBusy}
          >
            <Undo2 size={17} />
          </button>

          <button
            type="button"
            className="eda-icon-button"
            onClick={onRedo}
            title={canRedo ? 'Redo the last undone project file change' : 'Nothing to redo'}
            aria-label="Redo"
            disabled={!canRedo || historyBusy}
          >
            <Redo2 size={17} />
          </button>
        </div>

        <div className="eda-tool-separator" />

        <div className="eda-tool-group">
          <button
            type="button"
            className="eda-action-button primary"
            disabled
            title="Available when the analysis engine is connected"
          >
            <Play size={15} />
            <span>Run Analysis</span>
          </button>
        </div>

        <div className="eda-toolbar-status">
          <span className="toolbar-status-dot" />
          Project Open
        </div>

      </div>
    </section>
  )
}

export default EDAMenuBar
