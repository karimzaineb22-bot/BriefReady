import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileEdit,
  FilePlus2,
  FolderOpen,
  Sparkles,
} from 'lucide-react'
import {
  computeClarityMetrics,
  formatRelativeDate,
} from '../utils/briefFormatters'
import { getBriefStatus, getBriefStatusMeta } from '../utils/briefStatus'
import { SAMPLE_REQUESTS } from '../utils/sampleRequests'
import { EmptyState } from '../components/ui/EmptyState'
import { StatusBadge } from '../components/ui/StatusBadge'

export function OverviewView({
  savedBriefs,
  history,
  onStartNew,
  onStartWithSample,
  onNavigate,
  onOpenSaved,
  onOpenHistory,
}) {
  const draftCount = savedBriefs.filter((b) => getBriefStatus(b) === 'draft').length
  const approvedCount = savedBriefs.filter((b) => getBriefStatus(b) === 'approved').length

  const recentlyUpdated = [...savedBriefs]
    .sort((a, b) => {
      const aTime = new Date(a.updatedAt || a.createdAt || a.id || 0).getTime()
      const bTime = new Date(b.updatedAt || b.createdAt || b.id || 0).getTime()
      return bTime - aTime
    })
    .slice(0, 4)

  const recentHistory = history.slice(0, 4)

  return (
    <div className="view-enter">
      <section className="hero-banner">
        <div className="hero-content">
          <div className="hero-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            AI Project Clarity Workspace
          </div>
          <h1 className="hero-title">
            Turn vague requests into <span>clear, actionable briefs.</span>
          </h1>
          <p className="hero-desc">
            Paste any client email or project note. BriefReady separates confirmed
            requirements from ambiguities, links verbatim quotes, and prepares
            client-ready briefs you can preview and export as PDF.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={onStartNew}
            >
              <FilePlus2 size={16} aria-hidden="true" />
              New Brief
            </button>
            <button
              type="button"
              className="btn btn-lg hero-btn-secondary"
              onClick={() => onNavigate('saved')}
            >
              <FolderOpen size={16} aria-hidden="true" />
              Browse My Briefs
            </button>
          </div>
        </div>

        <div className="hero-workflow-card" aria-label="How BriefReady works">
          <div className="hero-workflow-title">How it works</div>
          <div className="workflow-step-list">
            <div className="workflow-step-item">
              <span className="workflow-step-num">1</span>
              <div>
                <strong>Capture the raw request</strong>
                <span>Original client wording stays intact for evidence.</span>
              </div>
            </div>
            <div className="workflow-step-item">
              <span className="workflow-step-num">2</span>
              <div>
                <strong>Review AI classification</strong>
                <span>Confirmed, unclear, and missing details with quotes.</span>
              </div>
            </div>
            <div className="workflow-step-item">
              <span className="workflow-step-num">3</span>
              <div>
                <strong>Preview, track &amp; export</strong>
                <span>Manage status, version history, and print-ready PDFs.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="kpi-grid" aria-label="Project overview metrics">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Saved Briefs</span>
            <span className="kpi-icon">
              <FolderOpen size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="kpi-value tabular-nums">{savedBriefs.length}</div>
          <div className="kpi-meta">Stored in this browser</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Draft Briefs</span>
            <span className="kpi-icon amber">
              <FileEdit size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="kpi-value tabular-nums">{draftCount}</div>
          <div className="kpi-meta">Ready for review &amp; edits</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Approved Briefs</span>
            <span className="kpi-icon green">
              <CheckCircle2 size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="kpi-value tabular-nums">{approvedCount}</div>
          <div className="kpi-meta">Signed off and ready to build</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Recent Analyses</span>
            <span className="kpi-icon violet">
              <Clock size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="kpi-value tabular-nums">{history.length}</div>
          <div className="kpi-meta">Recorded live API runs</div>
        </div>
      </section>

      <section className="card card-pad" style={{ marginBottom: 16 }}>
        <div className="card-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="card-title">Try a sample client request</h2>
            <p className="card-subtitle">
              Pre-fills the request composer so you can test live AI extraction in one click.
            </p>
          </div>
        </div>

        <div className="sample-grid">
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              className="sample-card"
              onClick={() => onStartWithSample(sample.text)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                <StatusBadge tone="accent">{sample.tag}</StatusBadge>
                <ArrowUpRight size={15} style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
              </div>
              <div className="sample-card-title">{sample.label}</div>
              <p className="sample-card-desc">{sample.text}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="overview-split">
        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recently updated briefs</h3>
              <p className="card-subtitle">Pick up where you left off.</p>
            </div>
            {savedBriefs.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('saved')}
              >
                View all <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {recentlyUpdated.length > 0 ? (
            <div className="recent-list">
              {recentlyUpdated.map((brief) => {
                const statusMeta = getBriefStatusMeta(brief)
                return (
                  <div key={brief.id} className="recent-item">
                    <div className="recent-item-body">
                      <div className="recent-item-title">{brief.title}</div>
                      <div className="recent-item-meta">
                        <StatusBadge tone={statusMeta.tone}>
                          {statusMeta.label}
                        </StatusBadge>
                        <span>
                          {formatRelativeDate(brief.updatedAt || brief.createdAt || brief.date)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenSaved(brief)}
                    >
                      Open
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState
              compact
              icon={FolderOpen}
              title="No saved briefs yet"
              description="Analyse a client request and save the resulting brief to track its status and versions here."
              action={
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onStartNew}
                >
                  Create your first brief
                </button>
              }
            />
          )}
        </div>

        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent analyses</h3>
              <p className="card-subtitle">Latest live backend runs.</p>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('history')}
              >
                View all <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {recentHistory.length > 0 ? (
            <div className="recent-list">
              {recentHistory.map((entry) => {
                const metrics = computeClarityMetrics(entry.analysis)
                return (
                  <div key={entry.id} className="recent-item">
                    <div className="recent-item-body">
                      <div className="recent-item-title">{entry.request}</div>
                      <div className="recent-item-meta">
                        <span>{formatRelativeDate(entry.createdAt || entry.date)}</span>
                        <span>
                          {metrics.confirmed} confirmed · {metrics.unclear} unclear · {metrics.missing} missing
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onOpenHistory(entry)}
                    >
                      Re-open
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState
              compact
              icon={Clock}
              title="No history recorded"
              description="Every successful AI analysis is logged here automatically."
            />
          )}
        </div>
      </section>
    </div>
  )
}
