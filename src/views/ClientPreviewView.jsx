import { useState } from 'react'
import {
  ArrowLeft,
  Copy,
  FileDown,
  Printer,
  Sparkles,
} from 'lucide-react'
import {
  formatFullDate,
  getChecklistItemKey,
  getItemText,
  normalizeBriefFields,
  parseBriefTextToFieldsSafe,
} from '../utils/briefFormatters'
import { getBriefStatusMeta } from '../utils/briefStatus'
import { StatusBadge } from '../components/ui/StatusBadge'

const PREVIEW_SECTIONS = [
  { key: 'overview', heading: 'Project Overview' },
  { key: 'deliverables', heading: 'Deliverables' },
  { key: 'timeline', heading: 'Timeline' },
  { key: 'constraints', heading: 'Constraints' },
  { key: 'outstanding_decisions', heading: 'Outstanding Decisions' },
]

export function ClientPreviewView({
  title,
  status,
  briefText,
  analysis,
  checkedItems,
  updatedAt,
  onBack,
  onCopy,
  onPrint,
  onExportPdf,
}) {
  const parsed = parseBriefTextToFieldsSafe(briefText)
  const fields = normalizeBriefFields(parsed.fields)
  const isUnstructured = !parsed.ok && parsed.hasUnstructuredContent
  const statusMeta = getBriefStatusMeta(status)

  const questions = analysis?.questions || []
  const checklist = analysis?.checklist || []
  const displayTitle = title?.trim() || 'Project Brief'
  const [fallbackDateIso] = useState(() => new Date().toISOString())
  const dateLabel = updatedAt
    ? formatFullDate(updatedAt)
    : formatFullDate(fallbackDateIso)

  return (
    <div className="view-enter preview-wrapper">
      <div className="preview-toolbar no-print">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onBack}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Back to Editor
        </button>

        <div className="preview-toolbar-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCopy}
          >
            <Copy size={14} aria-hidden="true" />
            Copy Brief
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onPrint}
          >
            <Printer size={14} aria-hidden="true" />
            Print
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onExportPdf}
          >
            <FileDown size={14} aria-hidden="true" />
            Export PDF
          </button>
        </div>
      </div>

      <article className="preview-document" aria-label="Client project brief preview">
        <header className="doc-header">
          <div className="doc-brand-row">
            <span className="doc-brand">
              <Sparkles size={14} aria-hidden="true" />
              BriefReady · Project Brief
            </span>
            <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
          </div>

          <h1 className="doc-title">{displayTitle}</h1>
          <p className="doc-date">Prepared {dateLabel}</p>
        </header>

        <div className="doc-body">
          {isUnstructured ? (
            <section className="doc-section">
              <div className="doc-text">{briefText.trim()}</div>
            </section>
          ) : (
            PREVIEW_SECTIONS.map((section) => (
              <section key={section.key} className="doc-section">
                <h2 className="doc-section-heading">{section.heading}</h2>
                <p className="doc-text">{fields[section.key]}</p>
              </section>
            ))
          )}

          {questions.length > 0 && (
            <section className="doc-section">
              <h2 className="doc-section-heading">Open Questions for Confirmation</h2>
              <ol className="doc-questions">
                {questions.map((item, idx) => (
                  <li key={idx}>{getItemText(item)}</li>
                ))}
              </ol>
            </section>
          )}

          {checklist.length > 0 && (
            <section className="doc-section">
              <h2 className="doc-section-heading">Deliverables Checklist</h2>
              <ul className="doc-checklist">
                {checklist.map((item, idx) => {
                  const key = getChecklistItemKey(item, idx)
                  const done =
                    checkedItems.includes(key) || checkedItems.includes(idx)
                  return (
                    <li key={key} className={done ? 'is-done' : undefined}>
                      <span className="doc-checkbox" aria-hidden="true">
                        {done ? '☑' : '☐'}
                      </span>
                      <span>{getItemText(item)}</span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>

        <footer className="doc-footer">
          <span>{displayTitle}</span>
          <span>Generated with BriefReady</span>
        </footer>
      </article>
    </div>
  )
}
