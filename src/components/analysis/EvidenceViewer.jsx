import { useEffect, useMemo, useRef } from 'react'
import { Bookmark, Copy, FileText, Highlighter, X } from 'lucide-react'
import { StatusBadge } from '../ui/StatusBadge'

function findQuoteRange(source, quote) {
  if (!quote) return null
  const trimmed = quote.trim()
  if (!trimmed) return null

  const lowerSource = source.toLowerCase()
  const lowerQuote = trimmed.toLowerCase()
  const start = lowerSource.indexOf(lowerQuote)
  if (start === -1) return null

  return { start, end: start + trimmed.length }
}

export function EvidenceViewer({
  originalText,
  activeHighlight,
  onClearHighlight,
  onQuickSave,
  onQuickCopy,
  isEditingSaved = false,
}) {
  const scrollContainerRef = useRef(null)
  const markRef = useRef(null)

  const matchRange = useMemo(
    () =>
      activeHighlight?.quote
        ? findQuoteRange(originalText, activeHighlight.quote)
        : null,
    [originalText, activeHighlight]
  )
  const quoteMatched = Boolean(matchRange)

  useEffect(() => {
    if (!activeHighlight || !matchRange) return

    const frame = requestAnimationFrame(() => {
      const container = scrollContainerRef.current
      const mark = markRef.current
      if (!container || !mark) return

      // Scroll inside the evidence panel container so the sticky layout stays calm
      const containerRect = container.getBoundingClientRect()
      const markRect = mark.getBoundingClientRect()
      const targetScrollTop =
        container.scrollTop +
        (markRect.top - containerRect.top) -
        container.clientHeight / 2 +
        markRect.height / 2

      container.scrollTo({
        top: Math.max(0, targetScrollTop),
        behavior: 'smooth',
      })
    })

    return () => cancelAnimationFrame(frame)
  }, [activeHighlight, matchRange])

  const highlightKey = activeHighlight
    ? `${activeHighlight.category}-${activeHighlight.index}-${matchRange?.start ?? 'none'}`
    : 'none'

  return (
    <section className="card card-pad sticky-panel" aria-labelledby="evidence-heading">
      <div className="card-header" style={{ marginBottom: 12 }}>
        <div>
          <h3 className="card-title evidence-title" id="evidence-heading">
            <FileText size={15} className="evidence-title-icon" aria-hidden="true" />
            Original client request
          </h3>
          <p className="card-subtitle">Evidence source</p>
        </div>

        {activeHighlight && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClearHighlight}
          >
            <X size={13} />
            Clear
          </button>
        )}
      </div>

      <div className="evidence-body" ref={scrollContainerRef}>
        {matchRange ? (
          <>
            {originalText.slice(0, matchRange.start)}
            <mark
              key={highlightKey}
              ref={markRef}
              className={`evidence-mark evidence-flash ${activeHighlight.category || 'unclear'}`}
            >
              {originalText.slice(matchRange.start, matchRange.end)}
            </mark>
            {originalText.slice(matchRange.end)}
          </>
        ) : (
          originalText
        )}
      </div>

      <div className="evidence-footer">
        {activeHighlight ? (
          <span className="evidence-footer-note">
            <StatusBadge tone={activeHighlight.category}>
              {activeHighlight.category === 'confirmed' ? 'Confirmed' : 'Unclear'} quote
            </StatusBadge>
            <span>
              {quoteMatched
                ? 'Scrolled to matching quote above.'
                : 'Exact substring not found verbatim.'}
            </span>
          </span>
        ) : (
          <span className="evidence-footer-note">
            <Highlighter size={13} aria-hidden="true" />
            Click any quoted requirement to scroll &amp; highlight it here.
          </span>
        )}
      </div>

      {(onQuickSave || onQuickCopy) && (
        <div className="evidence-quick-actions">
          {onQuickSave && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onQuickSave}
            >
              <Bookmark size={13} aria-hidden="true" />
              {isEditingSaved ? 'Save Changes' : 'Save Brief'}
            </button>
          )}
          {onQuickCopy && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onQuickCopy}
            >
              <Copy size={13} aria-hidden="true" />
              Copy Brief
            </button>
          )}
        </div>
      )}
    </section>
  )
}
