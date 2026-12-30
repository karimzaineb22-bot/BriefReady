import { useMemo, useState } from 'react'
import {
  Copy,
  Eye,
  FilePlus2,
  FolderOpen,
  History,
  Search,
  Trash2,
} from 'lucide-react'
import {
  computeClarityMetrics,
  formatFullDate,
  getChecklistItemKey,
  getClarityBand,
} from '../utils/briefFormatters'
import { BRIEF_STATUSES, getBriefStatus } from '../utils/briefStatus'
import { EmptyState } from '../components/ui/EmptyState'
import { StatusBadge } from '../components/ui/StatusBadge'

export function SavedBriefsView({
  savedBriefs,
  onOpenBrief,
  onPreviewBrief,
  onCopyBrief,
  onStatusChange,
  onRequestDelete,
  onStartNew,
}) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('updated')

  const filteredBriefs = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = savedBriefs.filter((item) => {
      if (statusFilter !== 'all' && getBriefStatus(item) !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        item.title?.toLowerCase().includes(q) ||
        item.request?.toLowerCase().includes(q) ||
        item.brief?.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'title') {
        return (a.title || '').localeCompare(b.title || '')
      }
      if (sortBy === 'updated') {
        const aUpd = new Date(a.updatedAt || a.createdAt || a.id || 0).getTime()
        const bUpd = new Date(b.updatedAt || b.createdAt || b.id || 0).getTime()
        return bUpd - aUpd
      }
      const aTime = new Date(a.createdAt || a.id || 0).getTime()
      const bTime = new Date(b.createdAt || b.id || 0).getTime()
      return sortBy === 'oldest' ? aTime - bTime : bTime - aTime
    })
  }, [savedBriefs, query, statusFilter, sortBy])

  const hasActiveFilter = Boolean(query.trim()) || statusFilter !== 'all'

  return (
    <div className="view-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Briefs</h1>
          <p className="page-subtitle">
            {savedBriefs.length > 0
              ? `Showing ${filteredBriefs.length} of ${savedBriefs.length} saved brief${savedBriefs.length === 1 ? '' : 's'}.`
              : 'Manage, filter, preview, and reopen project briefs saved in this browser.'}
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onStartNew}
          >
            <FilePlus2 size={16} aria-hidden="true" />
            New Brief
          </button>
        </div>
      </div>

      {savedBriefs.length > 0 && (
        <div className="filter-bar">
          <div className="search-wrap">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              className="search-input"
              placeholder="Search briefs by title, request, or deliverables…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search saved briefs"
            />
          </div>

          <select
            className="select-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            {BRIEF_STATUSES.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="select-input"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort saved briefs"
          >
            <option value="updated">Recently updated</option>
            <option value="newest">Newest created</option>
            <option value="oldest">Oldest created</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      )}

      {savedBriefs.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="Your brief library is empty"
          description="Analyse a client request and click “Save to My Briefs” to store structured briefs, track status, and keep version history."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={onStartNew}
            >
              <FilePlus2 size={15} aria-hidden="true" />
              Start your first brief
            </button>
          }
        />
      ) : filteredBriefs.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching briefs"
          description={
            hasActiveFilter
              ? 'Try adjusting your search keyword or status filter.'
              : 'No saved briefs found.'
          }
          action={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setQuery('')
                setStatusFilter('all')
              }}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="briefs-grid">
          {filteredBriefs.map((saved) => {
            const metrics = saved.analysis
              ? computeClarityMetrics(saved.analysis)
              : null
            const checklist = saved.analysis?.checklist || []
            const checked = Array.isArray(saved.checklist) ? saved.checklist : []
            const doneCount = checklist.filter((item, idx) => {
              const key = getChecklistItemKey(item, idx)
              return checked.includes(key) || checked.includes(idx)
            }).length
            const statusId = getBriefStatus(saved)
            const versionCount = Array.isArray(saved.versions)
              ? saved.versions.length
              : 0

            return (
              <article key={saved.id} className="saved-card">
                <div className="saved-card-head">
                  <div style={{ minWidth: 0 }}>
                    <h3 className="saved-card-title">{saved.title}</h3>
                    <div className="saved-card-date">
                      {saved.updatedAt
                        ? `Updated ${formatFullDate(saved.updatedAt)}`
                        : `Saved ${formatFullDate(saved.createdAt || saved.date)}`}
                    </div>
                  </div>

                  <select
                    className={`select-input status-select status-select-sm status-${statusId}`}
                    value={statusId}
                    onChange={(e) => onStatusChange(saved.id, e.target.value)}
                    aria-label={`Change status for ${saved.title}`}
                  >
                    {BRIEF_STATUSES.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="saved-card-excerpt">{saved.request}</p>

                <div className="pill-row">
                  {metrics && (
                    <StatusBadge tone={getClarityBand(metrics.score).tone}>
                      {metrics.score}% clarity
                    </StatusBadge>
                  )}
                  {metrics && (
                    <StatusBadge tone="neutral">
                      {metrics.confirmed} confirmed · {metrics.unclear} unclear
                    </StatusBadge>
                  )}
                  {checklist.length > 0 && (
                    <StatusBadge tone="neutral">
                      {doneCount}/{checklist.length} tasks
                    </StatusBadge>
                  )}
                  {versionCount > 0 && (
                    <StatusBadge tone="accent">
                      <History size={11} aria-hidden="true" />
                      {versionCount} prior ver.
                    </StatusBadge>
                  )}
                </div>

                <div className="saved-card-actions">
                  <div className="pill-row">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onOpenBrief(saved)}
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onPreviewBrief(saved)}
                    >
                      <Eye size={13} aria-hidden="true" />
                      Preview
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onCopyBrief(saved)}
                    >
                      <Copy size={13} aria-hidden="true" />
                      Copy
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={() => onRequestDelete(saved)}
                    aria-label={`Delete ${saved.title}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
