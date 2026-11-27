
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
}

function EDAMenuBar({
  onOpenProject,
  onSave,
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
            title="Undo will be available when editing history is implemented"
            disabled
          >
            <Undo2 size={17} />
          </button>

          <button
            type="button"
            className="eda-icon-button"
            title="Redo will be available when editing history is implemented"
            disabled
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
