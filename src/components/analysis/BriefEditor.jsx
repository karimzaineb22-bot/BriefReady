import { useState } from 'react'
import {
  AlertTriangle,
  Bookmark,
  Copy,
  CopyPlus,
  Download,
  Eye,
  FileCode2,
  FileText,
  History,
  RotateCcw,
} from 'lucide-react'
import {
  areBriefFieldsEqual,
  formatBriefText,
  normalizeBriefFieldsForEditing,
  parseBriefTextToFieldsSafe,
} from '../../utils/briefFormatters'
import { BRIEF_STATUSES, getBriefStatus } from '../../utils/briefStatus'

const STRUCTURED_FIELDS = [
  {
    key: 'overview',
    label: 'Project Overview',
    placeholder: 'To be confirmed — summarize the core project goal and audience…',
    fullWidth: true,
  },
  {
    key: 'deliverables',
    label: 'Deliverables',
    placeholder: 'To be confirmed — list expected outputs, pages, or features…',
    fullWidth: false,
  },
  {
    key: 'timeline',
    label: 'Timeline',
    placeholder: 'To be confirmed — target milestones or launch deadline…',
    fullWidth: false,
  },
  {
    key: 'constraints',
    label: 'Constraints',
    placeholder: 'To be confirmed — budget, tech stack, or scope limits…',
    fullWidth: false,
  },
  {
    key: 'outstanding_decisions',
    label: 'Outstanding Decisions',
    placeholder: 'To be confirmed — open questions awaiting client confirmation…',
    fullWidth: false,
  },
]

export function BriefEditor({
  briefText,
  aiBrief,
  briefTitle,
  status = 'draft',
  onStatusChange,
  versionCount = 0,
  isEditingSaved = false,
  isDirty = false,
  onBriefTextChange,
  onPreview,
  onOpenVersionHistory,
  onCopy,
  onSave,
  onSaveAsCopy,
  onResetToAiDraft,
  onExportMarkdown,
  onExportTxt,
}) {
  const [mode, setMode] = useState('structured')
  const [fields, setFields] = useState(
    () => parseBriefTextToFieldsSafe(briefText).fields
  )
  const [rawParseWarning, setRawParseWarning] = useState('')
  const [customRawText, setCustomRawText] = useState(null)

  const aiFields = aiBrief ? normalizeBriefFieldsForEditing(aiBrief) : null
  const canResetToAi = Boolean(
    aiFields && (customRawText !== null || !areBriefFieldsEqual(fields, aiFields))
  )

  const activeRawValue = customRawText !== null ? customRawText : briefText
  const currentStatus = getBriefStatus(status)

  const handleModeSwitch = (nextMode) => {
    if (nextMode === mode) return

    if (nextMode === 'raw') {
      setCustomRawText(formatBriefText(fields))
      setRawParseWarning('')
      setMode('raw')
      return
    }

    // Switching from Raw Text → Structured: preserve every character safely
    const parsed = parseBriefTextToFieldsSafe(activeRawValue)
    if (!parsed.ok && parsed.hasUnstructuredContent) {
      setRawParseWarning(
        'Standard section headings were removed, so your custom text was kept in Raw Text mode to avoid losing content.'
      )
      return
    }

    setFields(parsed.fields)
    setCustomRawText(null)
    onBriefTextChange(formatBriefText(parsed.fields))
    setRawParseWarning(
      parsed.hasUnstructuredContent
        ? 'Extra text before the first section was moved into Project Overview so nothing was lost.'
        : ''
    )
    setMode('structured')
  }

  const handleFieldChange = (key, value) => {
    const updated = { ...fields, [key]: value }
    setFields(updated)
    setCustomRawText(null)
    onBriefTextChange(formatBriefText(updated))
  }

  const handleRawChange = (value) => {
    setCustomRawText(value)
    setRawParseWarning('')
    onBriefTextChange(value)
  }

  const handleReset = () => {
    if (!aiFields) return
    setFields(aiFields)
    setCustomRawText(null)
    setRawParseWarning('')
    onResetToAiDraft?.()
  }

  return (
    <section className="card card-pad" aria-labelledby="brief-editor-heading">
      <div className="card-header editor-header-wrap">
        <div>
          <div className="brief-eyebrow-row">
            <h3 className="card-title" id="brief-editor-heading">
              {isEditingSaved && briefTitle ? briefTitle : 'Editable project brief'}
            </h3>
            {isDirty && (
              <span className="unsaved-pill" role="status">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="card-subtitle">
            {isEditingSaved
              ? 'Save updates this brief and preserves previous content in version history.'
              : 'Refine each section, preview for your client, or export as PDF / Markdown.'}
          </p>
        </div>

        <div className="editor-controls-row">
          {onStatusChange && (
            <label className="status-select-wrap">
              <span className="sr-only">Brief status</span>
              <select
                className={`select-input status-select status-${currentStatus}`}
                value={currentStatus}
                onChange={(e) => onStatusChange(e.target.value)}
                aria-label="Brief status"
              >
                {BRIEF_STATUSES.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {isEditingSaved && onOpenVersionHistory && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onOpenVersionHistory}
              title="View version history"
            >
              <History size={14} aria-hidden="true" />
              <span>History{versionCount > 0 ? ` (${versionCount})` : ''}</span>
            </button>
          )}

          {onPreview && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onPreview}
            >
              <Eye size={14} aria-hidden="true" />
              Preview
            </button>
          )}

          <div className="tabs-bar" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`tab-btn${mode === 'structured' ? ' active' : ''}`}
              onClick={() => handleModeSwitch('structured')}
            >
              <FileText size={14} aria-hidden="true" />
              Structured
            </button>
            <button
              type="button"
              className={`tab-btn${mode === 'raw' ? ' active' : ''}`}
              onClick={() => handleModeSwitch('raw')}
            >
              <FileCode2 size={14} aria-hidden="true" />
              Raw Text
            </button>
          </div>
        </div>
      </div>

      {rawParseWarning && (
        <div className="inline-alert warning" style={{ marginTop: 0, marginBottom: 14 }} role="alert">
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{rawParseWarning}</span>
        </div>
      )}

      {mode === 'structured' ? (
        <div className="brief-fields-grid">
          {STRUCTURED_FIELDS.map((field) => (
            <div
              key={field.key}
              className={field.fullWidth ? 'brief-field-full' : undefined}
            >
              <label
                className="field-label"
                htmlFor={`brief-field-${field.key}`}
              >
                {field.label}
              </label>
              <textarea
                id={`brief-field-${field.key}`}
                className="field-textarea"
                value={fields[field.key]}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                placeholder={field.placeholder}
              />
            </div>
          ))}
        </div>
      ) : (
        <textarea
          className="brief-raw-textarea"
          value={activeRawValue}
          onChange={(e) => handleRawChange(e.target.value)}
          aria-label="Raw editable project brief"
        />
      )}

      <div className="brief-toolbar">
        <div className="brief-toolbar-group">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onExportTxt}
          >
            <Download size={14} aria-hidden="true" />
            Export .txt
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onExportMarkdown}
          >
            <Download size={14} aria-hidden="true" />
            Export .md
          </button>
          {aiFields && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleReset}
              disabled={!canResetToAi}
              title={
                canResetToAi
                  ? 'Restore the original brief generated by the AI analysis'
                  : 'Brief currently matches the AI draft'
              }
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset to AI Draft
            </button>
          )}
        </div>

        <div className="brief-toolbar-group">
          {isEditingSaved && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onSaveAsCopy}
            >
              <CopyPlus size={15} aria-hidden="true" />
              Save as New Copy
            </button>
          )}
          <button type="button" className="btn btn-soft" onClick={onSave}>
            <Bookmark size={15} aria-hidden="true" />
            {isEditingSaved ? 'Save Changes' : 'Save to My Briefs'}
          </button>
          <button type="button" className="btn btn-primary" onClick={onCopy}>
            <Copy size={15} aria-hidden="true" />
            Copy Brief
          </button>
        </div>
      </div>
    </section>
  )
}
