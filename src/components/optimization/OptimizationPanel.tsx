import { useState } from 'react'
import { Loader2, Play, TriangleAlert } from 'lucide-react'

import {
  getApiErrorResponse,
  getApiErrorMessage,
  getApiErrorStatus,
  startOptimization,
} from '../../services/api'
import { logExecutionEvent } from '../../services/executionLog'

interface OptimizationPanelProps {
  circuitId: string | null
  graphReady: boolean
}

function OptimizationPanel({
  circuitId,
  graphReady,
}: OptimizationPanelProps) {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function requestOptimization() {
    if (!circuitId || !graphReady || loading) return

    setLoading(true)
    setMessage('')
    setError('')
    logExecutionEvent(
      'info',
      'Optimization',
      `Requesting optimization status for circuit ${circuitId}.`,
    )

    try {
      const result = await startOptimization(circuitId)
      const message = `Optimization status: ${result.status}. ${result.message}`
      setMessage(message)
      logExecutionEvent(
        result.status === 'not_implemented' ? 'warning' : 'success',
        'Optimization',
        message,
        result,
      )
    } catch (requestError: unknown) {
      const detail = getApiErrorMessage(requestError)
      const status = getApiErrorStatus(requestError)
      if (status === 501) {
        setMessage(`Optimization not implemented yet. ${detail}`)
        logExecutionEvent(
          'warning',
          'Optimization',
          `HTTP 501: ${detail}`,
          getApiErrorResponse(requestError),
        )
      } else {
        setError(detail)
        logExecutionEvent(
          'error',
          'Optimization',
          status ? `HTTP ${status}: ${detail}` : detail,
          getApiErrorResponse(requestError),
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      width: 'min(640px, 90%)',
      padding: '24px',
      border: '1px solid #dce3eb',
      borderRadius: '9px',
      background: '#ffffff',
      color: '#26384e',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '9px',
        color: '#a36b17',
        fontSize: '13px',
        fontWeight: 700,
      }}>
        <TriangleAlert size={18} />
        Optimization not implemented yet
      </div>

      <p style={{ color: '#64748b', fontSize: '12px', lineHeight: 1.7 }}>
        The backend optimization endpoint currently returns HTTP 501. No NSGA-II or GNN run has occurred, and no placement metrics or candidate results are available.
      </p>

      {!circuitId ? (
        <p style={{ color: '#718096', fontSize: '11px' }}>
          Upload a .bench circuit to enable the backend status request.
        </p>
      ) : !graphReady ? (
        <p style={{ color: '#718096', fontSize: '11px' }}>
          Process the circuit in Circuit Analyzer before requesting optimization status.
        </p>
      ) : null}

      <button
        type="button"
        onClick={() => void requestOptimization()}
        disabled={!circuitId || !graphReady || loading}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '9px 13px',
          border: 0,
          borderRadius: '5px',
          background: '#245b91',
          color: '#ffffff',
          opacity: !circuitId || !graphReady || loading ? 0.55 : 1,
          cursor: !circuitId || !graphReady || loading ? 'not-allowed' : 'pointer',
          fontSize: '12px',
        }}
      >
        {loading ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
        {loading ? 'Checking backend...' : 'Request optimization status'}
      </button>

      {message && (
        <div
          role="status"
          style={{
            marginTop: '14px',
            padding: '11px',
            border: '1px solid #e6c98e',
            borderRadius: '5px',
            background: '#fff8e9',
            color: '#805b20',
            fontSize: '12px',
            lineHeight: 1.6,
          }}
        >
          {message}
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            marginTop: '14px',
            padding: '11px',
            border: '1px solid #f1b6b2',
            borderRadius: '5px',
            background: '#fef3f2',
            color: '#b42318',
            fontSize: '12px',
          }}
        >
          {error}
        </div>
      )}
    </div>
  )
}

export default OptimizationPanel
