import { Copy, MessageSquareQuote } from 'lucide-react'
import { getItemText } from '../../utils/briefFormatters'
import { EmptyState } from '../ui/EmptyState'

export function ClientQuestions({ questions, onCopyOne, onCopyAll }) {
  return (
    <section className="card card-pad" aria-labelledby="questions-heading">
      <div className="card-header">
        <div>
          <h3 className="card-title" id="questions-heading">
            Questions for the client
          </h3>
          <p className="card-subtitle">
            Send these clarifying questions before locking scope or timeline.
          </p>
        </div>

        {questions.length > 0 && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCopyAll}
          >
            <Copy size={13} />
            Copy all
          </button>
        )}
      </div>

      {questions.length > 0 ? (
        <ol className="question-list">
          {questions.map((item, idx) => {
            const text = getItemText(item)
            return (
              <li key={idx} className="question-row">
                <div className="question-left">
                  <span className="question-num tabular-nums">{idx + 1}</span>
                  <span className="question-text">{text}</span>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => onCopyOne(text)}
                  title="Copy question"
                  aria-label={`Copy question ${idx + 1}`}
                >
                  <Copy size={14} />
                </button>
              </li>
            )
          })}
        </ol>
      ) : (
        <EmptyState
          compact
          icon={MessageSquareQuote}
          title="No clarification questions returned"
          description="Follow-up questions will appear here when ambiguities or gaps are found."
        />
      )}
    </section>
  )
}
