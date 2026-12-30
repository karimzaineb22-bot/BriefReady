import { useEffect, useState } from 'react'
import { Check, Loader2, Sparkles } from 'lucide-react'

const STAGES = [
  'Reading client request',
  'Classifying requirements',
  'Extracting verbatim quotes',
  'Drafting brief & questions',
]

export function AnalysisLoader() {
  const [stageIndex, setStageIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setStageIndex((prev) => (prev < STAGES.length - 1 ? prev + 1 : prev))
    }, 1400)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="loading-card" aria-live="polite" aria-busy="true">
      <div className="loader-orb" aria-hidden="true">
        <Sparkles size={24} />
      </div>

      <h3 className="loading-title">Analysing your project request</h3>
      <p className="loading-desc">
        Separating confirmed facts from ambiguous wording and missing decisions…
      </p>

      <div className="loading-steps">
        {STAGES.map((stage, index) => {
          const isDone = index < stageIndex
          const isActive = index === stageIndex
          return (
            <span
              key={stage}
              className={`loading-step-pill${isDone ? ' done' : ''}${isActive ? ' active' : ''}`}
            >
              {isDone ? (
                <Check size={13} />
              ) : isActive ? (
                <Loader2 size={13} className="spin" />
              ) : null}
              {stage}
            </span>
          )
        })}
      </div>

      <div className="skeleton-grid" aria-hidden="true">
        <div className="skeleton-card" />
        <div className="skeleton-card" />
        <div className="skeleton-card" />
      </div>
    </section>
  )
}
