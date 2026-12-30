import {
  AlertCircle,
  ArrowUpRight,
  ChevronDown,
  FileText,
  PencilLine,
  RotateCcw,
  Sparkles,
  WifiOff,
} from 'lucide-react'
import { SAMPLE_REQUESTS } from '../../utils/sampleRequests'

export function RequestComposer({
  request,
  submittedRequest,
  onChange,
  onAnalyse,
  onClear,
  loading,
  error,
  backendStatus,
  onRetryHealth,
  collapsed = false,
  onExpand,
  onCollapse,
  hasAnalysis = false,
}) {
  const charCount = request.length
  const trimmedLength = request.trim().length
  const isReady = trimmedLength >= 20
  const previewText = (submittedRequest || request).trim().replace(/\s+/g, ' ')
  const wordCount = previewText ? previewText.split(' ').length : 0

  if (collapsed && hasAnalysis && !loading) {
    return (
      <section className="card composer-collapsed composer-transition" aria-label="Submitted client request summary">
        <div className="composer-collapsed-left">
          <div className="composer-collapsed-icon" aria-hidden="true">
            <FileText size={15} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="composer-collapsed-meta">
              <span className="composer-summary-label">Client request</span>
              <span className="composer-word-count tabular-nums">
                {wordCount} words · {previewText.length.toLocaleString()} chars
              </span>
            </div>
            <p className="composer-collapsed-preview">{previewText}</p>
          </div>
        </div>

        <div className="composer-collapsed-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onExpand}
          >
            <PencilLine size={14} />
            Edit Request
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="card card-pad composer-transition" aria-labelledby="composer-heading">
      <div className="card-header">
        <div>
          <h2 className="card-title" id="composer-heading">
            <Sparkles size={15} style={{ verticalAlign: '-2px', marginRight: 6, color: 'var(--accent-primary)' }} aria-hidden="true" />
            Client request
          </h2>
          <p className="card-subtitle">
            Paste the message, email, or notes exactly as your client shared them.
            Original wording stays intact for evidence checking.
          </p>
        </div>

        {hasAnalysis && !loading && onCollapse && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onCollapse}
          >
            Collapse
            <ChevronDown size={14} style={{ transform: 'rotate(180deg)' }} />
          </button>
        )}
      </div>

      <div className="composer-samples">
        <span className="composer-samples-label">Try a sample prompt:</span>
        {SAMPLE_REQUESTS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            className="chip-btn"
            disabled={loading}
            onClick={() => onChange(sample.text)}
          >
            {sample.label}
          </button>
        ))}
      </div>

      <textarea
        className="composer-textarea"
        value={request}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !loading) {
            e.preventDefault()
            onAnalyse()
          }
        }}
        maxLength={5000}
        disabled={loading}
        placeholder="Example: I need a modern website for my bakery. It should be simple, attractive, and ready ASAP. Customers should browse our menu and maybe order custom cakes..."
        aria-label="Client project request"
      />

      <div className="composer-meta">
        <span className={`char-hint${isReady ? ' ready' : ''}`}>
          {isReady
            ? 'Ready to analyse with AI · Press Ctrl/Cmd+Enter'
            : `${Math.max(0, 20 - trimmedLength)} more characters needed (min. 20)`}
        </span>
        <span className="tabular-nums">{charCount.toLocaleString()} / 5,000 characters</span>
      </div>

      {backendStatus === 'offline' && (
        <div className="inline-alert warning" role="alert">
          <WifiOff size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong>Backend server appears offline.</strong> Start{' '}
            <code>app.py</code> on <code>http://127.0.0.1:5000</code> to run AI analysis.
          </div>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={onRetryHealth}
          >
            Retry
          </button>
        </div>
      )}

      {error && (
        <div className="inline-alert error" role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      <div className="composer-actions">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onClear}
          disabled={loading || (!request && !error && !hasAnalysis)}
        >
          <RotateCcw size={15} />
          Clear
        </button>

        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={onAnalyse}
          disabled={loading}
        >
          {loading ? (
            'Analysing request…'
          ) : (
            <>
              {hasAnalysis ? 'Re-analyse Request' : 'Analyse Request'}
              <ArrowUpRight size={17} />
            </>
          )}
        </button>
      </div>
    </section>
  )
}
