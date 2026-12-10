export type ExecutionLogLevel = 'info' | 'success' | 'warning' | 'error'

export interface ExecutionLogEntry {
  id: string
  timestamp: string
  level: ExecutionLogLevel
  operation: string
  message: string
  response?: unknown
}

const executionLogEvent = 'execution-console:log'
let nextLogId = 0

export function logExecutionEvent(
  level: ExecutionLogLevel,
  operation: string,
  message: string,
  response?: unknown,
): void {
  if (typeof window === 'undefined') return

  const entry: ExecutionLogEntry = {
    id: `${Date.now()}-${nextLogId++}`,
    timestamp: new Date().toISOString(),
    level,
    operation,
    message,
    ...(response === undefined ? {} : { response }),
  }

  window.dispatchEvent(
    new CustomEvent<ExecutionLogEntry>(executionLogEvent, { detail: entry }),
  )
}

export function subscribeToExecutionLogs(
  listener: (entry: ExecutionLogEntry) => void,
): () => void {
  const handleLog = (event: Event) => {
    listener((event as CustomEvent<ExecutionLogEntry>).detail)
  }

  window.addEventListener(executionLogEvent, handleLog)
  return () => window.removeEventListener(executionLogEvent, handleLog)
}
