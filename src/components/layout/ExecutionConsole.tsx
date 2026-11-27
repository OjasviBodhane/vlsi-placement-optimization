
import {
  Terminal,
  ChevronDown,
  Trash2,
  Maximize2,
  Circle,
} from 'lucide-react'

function ExecutionConsole() {
  return (
    <section className="execution-console">
      <div className="console-header">
        <div className="console-title">
          <Terminal size={17} />
          <span>Execution Console</span>
          <span className="console-tab active">Output</span>
          <span className="console-tab">Errors</span>
        </div>

        <div className="console-actions">
          <button title="Clear console">
            <Trash2 size={15} />
          </button>

          <button title="Expand console">
            <Maximize2 size={15} />
          </button>

          <button title="Collapse console">
            <ChevronDown size={16} />
          </button>
        </div>
      </div>

      <div className="console-body">
        <div className="console-line">
          <span className="console-time">[SYSTEM]</span>
          <span className="console-info">
            Chip Replacement Studio initialized.
          </span>
        </div>

        <div className="console-line">
          <span className="console-time">[INFO]</span>
          <span className="console-info">
            EDA workspace is ready.
          </span>
        </div>

        <div className="console-line">
          <span className="console-time">[INFO]</span>
          <span className="console-info">
            Waiting for design input...
          </span>
        </div>

        <div className="console-line console-ready">
          <span className="console-time">
            <Circle size={9} fill="currentColor" />
            [READY]
          </span>
          <span>Awaiting user operation.</span>
        </div>
      </div>

      <div className="console-footer">
        <span>Console Status: Ready</span>
        <span>Process: Idle</span>
      </div>
    </section>
  )
}

export default ExecutionConsole
