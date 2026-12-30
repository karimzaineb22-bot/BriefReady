import { useMemo, useState } from 'react'
import {
  BookmarkPlus,
  Check,
  Clock,
  FilePlus2,
  Search,
  Trash2,
} from 'lucide-react'
import {
  computeClarityMetrics,
  formatFullDate,
  getClarityBand,
} from '../utils/briefFormatters'
import { EmptyState } from '../components/ui/EmptyState'
import { StatusBadge } from '../components/ui/StatusBadge'

export function HistoryView({
  history,
  savedBriefs,
  onOpenEntry,
  onSaveEntry,
  onRequestDeleteEntry,
  onRequestClearHistory,
  onStartNew,
}) {
  const [query, setQuery] = useState('')

  const savedRequestSet = useMemo(
    () =>
      new Set(
        (savedBriefs || [])
          .map((item) => item.request?.trim())
          .filter(Boolean)
      ),
    [savedBriefs]
  )

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return history
    return history.filter((entry) => entry.request?.toLowerCase().includes(q))
  }, [history, query])

  return (
    <div className="view-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analysis History</h1>
          <p className="page-subtitle">
            {history.length > 0
              ? `${history.length} automatic snapshot${history.length === 1 ? '' : 's'} of live AI analyses in this browser.`
              : 'Automatic log of every AI analysis run in this browser.'}
          </p>
        </div>

        <div className="page-actions">
          {history.length > 0 && (
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              onClick={onRequestClearHistory}
            >
              <Trash2 size={14} aria-hidden="true" />
              Clear History
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={onStartNew}
          >
            <FilePlus2 size={16} aria-hidden="true" />
            New Analysis
          </button>
        </div>
      </div>

      {history.length > 0 && (
        <div className="filter-bar">
          <div className="search-wrap">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              className="search-input"
              placeholder="Filter history by request text…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter analysis history"
            />
          </div>
        </div>
      )}

      {history.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No analyses yet"
          description="Whenever you analyse a client request against the backend API, a snapshot is recorded here automatically."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={onStartNew}
            >
              Run your first analysis
            </button>
          }
        />
      ) : filteredHistory.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching history entries"
          description={`Nothing in your history matched “${query}”.`}
          action={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setQuery('')}
            >
              Clear filter
            </button>
          }
        />
      ) : (
        <div className="history-list" role="list">
          {filteredHistory.map((entry) => {
            const metrics = computeClarityMetrics(entry.analysis)
            const band = getClarityBand(metrics.score)
            const isSaved = savedRequestSet.has(entry.request?.trim())

            return (
              <div key={entry.id} className="history-row" role="listitem">
                <div style={{ minWidth: 0 }}>
                  <div className="history-request-text">{entry.request}</div>
                  <div className="history-time-row">
                    <span className="history-time">
                      {formatFullDate(entry.createdAt || entry.date)}
                    </span>
                    {isSaved && (
                      <StatusBadge tone="accent">
                        <Check size={11} aria-hidden="true" />
                        Saved
                      </StatusBadge>
                    )}
                  </div>
                </div>

                <div className="pill-row">
                  <StatusBadge tone="confirmed">{metrics.confirmed} confirmed</StatusBadge>
                  <StatusBadge tone="unclear">{metrics.unclear} unclear</StatusBadge>
                  <StatusBadge tone="missing">{metrics.missing} missing</StatusBadge>
                </div>

                <StatusBadge tone={band.tone}>{metrics.score}% clarity</StatusBadge>

                <div className="history-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenEntry(entry)}
                  >
                    Re-open
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Save to My Briefs"
                    aria-label="Save entry to My Briefs"
                    onClick={() => onSaveEntry(entry)}
                  >
                    <BookmarkPlus size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger-hover"
                    title="Delete history entry"
                    aria-label="Delete history entry"
                    onClick={() => onRequestDeleteEntry(entry)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
