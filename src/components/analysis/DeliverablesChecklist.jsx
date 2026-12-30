import { CheckSquare, Copy } from 'lucide-react'
import { getChecklistItemKey, getItemText } from '../../utils/briefFormatters'
import { EmptyState } from '../ui/EmptyState'

export function DeliverablesChecklist({
  items,
  checkedKeys,
  onToggle,
  onCopyChecklist,
}) {
  const doneCount = items.filter((item, idx) => {
    const key = getChecklistItemKey(item, idx)
    return checkedKeys.includes(key) || checkedKeys.includes(idx)
  }).length
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0

  return (
    <section className="card card-pad" aria-labelledby="checklist-heading">
      <div className="card-header">
        <div>
          <h3 className="card-title" id="checklist-heading">
            Deliverables checklist
          </h3>
          <p className="card-subtitle">
            Track team tasks before kicking off development.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCopyChecklist}
          >
            <Copy size={13} />
            Copy
          </button>
        )}
      </div>

      {items.length > 0 ? (
        <>
          <div className="progress-row">
            <div className="meter-track" aria-label={`Checklist progress: ${pct}%`}>
              <div
                className="meter-seg confirmed"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="progress-label tabular-nums">
              {doneCount}/{items.length} done ({pct}%)
            </span>
          </div>

          <div className="checklist-items">
            {items.map((item, idx) => {
              const key = getChecklistItemKey(item, idx)
              const isChecked =
                checkedKeys.includes(key) || checkedKeys.includes(idx)
              const text = getItemText(item)

              return (
                <label
                  key={key}
                  className={`check-row${isChecked ? ' checked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onToggle(key, idx)}
                  />
                  <span className="check-row-text">{text}</span>
                </label>
              )
            })}
          </div>
        </>
      ) : (
        <EmptyState
          compact
          icon={CheckSquare}
          title="No checklist items returned"
          description="Actionable deliverables will appear here after analysis."
        />
      )}
    </section>
  )
}
