import { RefreshCw } from 'lucide-react'

export function BackendStatusBadge({ status, onRetry, compact = false }) {
  const labelMap = {
    online: 'API Connected',
    offline: 'API Offline',
    checking: 'Checking API…',
  }

  return (
    <button
      type="button"
      className={`status-pill ${status}`}
      onClick={onRetry}
      title={
        status === 'online'
          ? 'Connected to BriefReady Flask backend (/api/health). Click to re-check.'
          : status === 'offline'
            ? 'Backend unreachable on port 5000. Click to retry health check.'
            : 'Checking backend connection…'
      }
      aria-label={labelMap[status] || 'API status'}
    >
      <span className="status-dot" aria-hidden="true" />
      <span className="status-pill-text">{labelMap[status]}</span>
      {!compact && status === 'offline' && <RefreshCw size={12} />}
    </button>
  )
}
