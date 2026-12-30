import {
  CheckCircle2,
  CircleHelp,
  Highlighter,
  PlusCircle,
  Quote,
} from 'lucide-react'
import { getItemQuote, getItemReason, getItemText } from '../../utils/briefFormatters'
import { EmptyState } from '../ui/EmptyState'

const TAB_CONFIG = [
  { id: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { id: 'unclear', label: 'Unclear', icon: CircleHelp },
  { id: 'missing', label: 'Missing', icon: PlusCircle },
]

export function RequirementsTabs({
  confirmed,
  unclear,
  missing,
  activeTab,
  onTabChange,
  activeHighlight,
  onSelectHighlight,
}) {
  const lists = { confirmed, unclear, missing }
  const currentItems = lists[activeTab] || []

  return (
    <section className="card card-pad" aria-labelledby="requirements-heading">
      <div className="card-header" style={{ marginBottom: 14 }}>
        <div>
          <h3 className="card-title" id="requirements-heading">
            Requirement breakdown
          </h3>
          <p className="card-subtitle">
            Every finding extracted by the AI engine, grounded in client wording.
          </p>
        </div>
      </div>

      <div className="tabs-bar" role="tablist" aria-label="Requirement categories">
        {TAB_CONFIG.map((tab) => {
          const Icon = tab.icon
          const count = lists[tab.id].length
          const isActive = activeTab === tab.id

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`tab-btn ${tab.id}${isActive ? ' active' : ''}`}
              onClick={() => onTabChange(tab.id)}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
              <span className="tab-count tabular-nums">{count}</span>
            </button>
          )
        })}
      </div>

      {currentItems.length > 0 ? (
        <div className="req-list" role="tabpanel">
          {currentItems.map((item, index) => {
            const text = getItemText(item)
            const quote = getItemQuote(item)
            const reason = getItemReason(item)
            const hasQuote = Boolean(quote) && activeTab !== 'missing'
            const isHighlighted =
              hasQuote &&
              activeHighlight?.category === activeTab &&
              activeHighlight?.index === index

            const content = (
              <>
                <div className="req-card-head">
                  <span className="req-text">{text}</span>
                  {hasQuote && (
                    <span className="quote-hint">
                      <Highlighter size={12} />
                      {isHighlighted ? 'Showing' : 'Highlight'}
                    </span>
                  )}
                </div>

                {quote && (
                  <div className={`quote-box ${activeTab}`}>
                    <Quote size={13} style={{ flexShrink: 0, marginTop: 2, opacity: 0.7 }} />
                    <blockquote>“{quote}”</blockquote>
                  </div>
                )}

                {reason && (
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Why it needs clarification: {reason}
                  </p>
                )}
              </>
            )

            if (hasQuote) {
              return (
                <button
                  key={`${activeTab}-${index}`}
                  type="button"
                  className={`req-card interactive${isHighlighted ? ' active-quote' : ''}`}
                  onClick={() =>
                    onSelectHighlight(
                      isHighlighted
                        ? null
                        : { category: activeTab, index, quote }
                    )
                  }
                >
                  {content}
                </button>
              )
            }

            return (
              <div key={`${activeTab}-${index}`} className="req-card">
                {content}
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState
          compact
          icon={TAB_CONFIG.find((t) => t.id === activeTab)?.icon}
          title={`No ${activeTab} items returned`}
          description="The analysis engine did not identify any requirements in this category for this request."
        />
      )}
    </section>
  )
}
