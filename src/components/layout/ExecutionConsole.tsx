import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Terminal,
  Trash2,
} from 'lucide-react'

import type { ExecutionLogEntry } from '../../services/executionLog'

interface ExecutionConsoleProps {
  logs: ExecutionLogEntry[]
  onClear: () => void
}

function ExecutionConsole({ logs, onClear }: ExecutionConsoleProps) {
  const [activeTab, setActiveTab] = useState<'output' | 'errors'>('output')
  const [expanded, setExpanded] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)

  const visibleLogs = activeTab === 'errors'
    ? logs.filter((entry) => entry.level === 'error' || entry.level === 'warning')
    : logs
  const latestLog = logs[logs.length - 1]

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight
    }
  }, [activeTab, logs])

  return (
    <section
      className={`execution-console${expanded ? ' expanded' : ''}${collapsed ? ' collapsed' : ''}`}
      aria-label="Execution Console"
    >
      <div className="console-header">
        <div className="console-title">
          <Terminal size={17} />
          <span>Execution Console</span>
          <button
            type="button"
            className={`console-tab${activeTab === 'output' ? ' active' : ''}`}
            onClick={() => setActiveTab('output')}
            aria-pressed={activeTab === 'output'}
          >
            Output
          </button>
          <button
            type="button"
            className={`console-tab${activeTab === 'errors' ? ' active' : ''}`}
            onClick={() => setActiveTab('errors')}
            aria-pressed={activeTab === 'errors'}
          >
            Errors
          </button>
        </div>

        <div className="console-actions">
          <button
            type="button"
            title="Clear console"
            aria-label="Clear console"
            onClick={onClear}
          >
            <Trash2 size={15} />
          </button>
          <button
            type="button"
            title={expanded ? 'Restore console size' : 'Expand console'}
            aria-label={expanded ? 'Restore console size' : 'Expand console'}
            aria-pressed={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            <Maximize2 size={15} />
          </button>
          <button
            type="button"
            title={collapsed ? 'Expand console output' : 'Collapse console output'}
            aria-label={collapsed ? 'Expand console output' : 'Collapse console output'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          <div className="console-body" ref={bodyRef} aria-live="polite">
            {visibleLogs.length === 0 ? (
              <div className="console-empty">
                {activeTab === 'errors'
                  ? 'No errors or unavailable operations recorded.'
                  : 'No execution events yet. Upload or process a circuit to see activity.'}
              </div>
            ) : visibleLogs.map((entry) => (
              <div
                className={`console-line console-level-${entry.level}`}
                key={entry.id}
              >
                <time
                  className="console-time"
                  dateTime={entry.timestamp}
                  title={new Date(entry.timestamp).toLocaleString()}
                >
                  {new Date(entry.timestamp).toLocaleTimeString()}
                </time>
                <div className="console-entry">
                  <div className="console-message">
                    <span className="console-level-label">
                      [{entry.level.toUpperCase()}]
                    </span>
                    <strong>{entry.operation}:</strong> {entry.message}
                  </div>
                  {entry.response !== undefined && (
                    <details className="console-response">
                      <summary>Backend response details</summary>
                      <pre>{JSON.stringify(entry.response, null, 2)}</pre>
                    </details>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="console-footer">
            <span>
              Console Status: {latestLog ? latestLog.level.toUpperCase() : 'Ready'}
            </span>
            <span>Process: {latestLog?.operation ?? 'Idle'}</span>
          </div>
        </>
      )}
    </section>
  )
}

export default ExecutionConsole
