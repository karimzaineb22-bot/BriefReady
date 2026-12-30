import { useEffect, useRef, useState } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
]

export function ThemeMenu({ theme, resolvedTheme, onChange }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const ActiveIcon = resolvedTheme === 'dark' ? Moon : Sun
  const currentLabel =
    THEME_OPTIONS.find((opt) => opt.id === theme)?.label || 'System'

  return (
    <div className="theme-menu" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="theme-trigger-btn"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Theme: ${currentLabel}. Change appearance`}
        title={`Theme: ${currentLabel}`}
      >
        <ActiveIcon size={15} aria-hidden="true" />
        <span className="theme-trigger-label">{currentLabel}</span>
      </button>

      {open && (
        <div
          className="theme-dropdown"
          role="menu"
          aria-label="Theme options"
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon
            const isSelected = theme === option.id
            return (
              <button
                key={option.id}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                className={`theme-option${isSelected ? ' active' : ''}`}
                onClick={() => {
                  onChange(option.id)
                  setOpen(false)
                  triggerRef.current?.focus()
                }}
              >
                <span className="theme-option-left">
                  <Icon size={15} aria-hidden="true" />
                  <span>{option.label}</span>
                </span>
                {isSelected && <Check size={14} aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
