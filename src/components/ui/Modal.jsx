import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
}) {
  const prevFocusRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    prevFocusRef.current = document.activeElement

    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }

    document.addEventListener('keydown', handleKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = prevOverflow
      if (
        prevFocusRef.current &&
        typeof prevFocusRef.current.focus === 'function'
      ) {
        prevFocusRef.current.focus()
      }
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h3 className="modal-title" id="modal-title">
              {title}
            </h3>
            {subtitle && <p className="modal-subtitle">{subtitle}</p>}
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">{children}</div>

        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  )
}
