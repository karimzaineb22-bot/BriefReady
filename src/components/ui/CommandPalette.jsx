import { useEffect, useMemo, useRef, useState } from 'react'
import { CornerDownLeft, Search } from 'lucide-react'

export function CommandPalette({ open, commands, onClose }) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const prevFocusRef = useRef(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(q) ||
        cmd.group.toLowerCase().includes(q) ||
        (cmd.keywords || '').toLowerCase().includes(q)
    )
  }, [commands, query])

  const grouped = useMemo(() => {
    const map = new Map()
    filtered.forEach((cmd, idx) => {
      if (!map.has(cmd.group)) map.set(cmd.group, [])
      map.get(cmd.group).push({ ...cmd, flatIndex: idx })
    })
    return Array.from(map.entries())
  }, [filtered])

  useEffect(() => {
    if (!open) return undefined

    prevFocusRef.current = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus()
    })

    return () => {
      cancelAnimationFrame(frame)
      document.body.style.overflow = prevOverflow
      if (
        prevFocusRef.current &&
        typeof prevFocusRef.current.focus === 'function'
      ) {
        prevFocusRef.current.focus()
      }
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const activeEl = listRef.current?.querySelector(
      `[data-cmd-index="${activeIndex}"]`
    )
    activeEl?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  const clampedIndex =
    filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0

  const handleClose = () => {
    setQuery('')
    setActiveIndex(0)
    onClose()
  }

  const handleSelect = (cmd) => {
    if (!cmd) return
    handleClose()
    cmd.onSelect?.()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      handleClose()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!filtered.length) return
      setActiveIndex((prev) => (prev + 1) % filtered.length)
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!filtered.length) return
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length)
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSelect(filtered[clampedIndex])
    }
  }

  if (!open) return null

  return (
    <div
      className="modal-overlay cmd-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
    >
      <div className="cmd-card" onKeyDown={handleKeyDown}>
        <div className="cmd-search-row">
          <Search size={17} className="cmd-search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIndex(0)
            }}
            placeholder="Type a command or jump to a view…"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-listbox"
            aria-autocomplete="list"
          />
          <kbd className="cmd-kbd">Esc</kbd>
        </div>

        <div className="cmd-list" id="cmd-listbox" role="listbox" ref={listRef}>
          {grouped.length === 0 ? (
            <div className="cmd-empty">
              No commands matching “{query}”.
            </div>
          ) : (
            grouped.map(([groupName, items]) => (
              <div key={groupName} className="cmd-group">
                <div className="cmd-group-label">{groupName}</div>
                {items.map((item) => {
                  const Icon = item.icon
                  const isActive = item.flatIndex === clampedIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      data-cmd-index={item.flatIndex}
                      className={`cmd-item${isActive ? ' active' : ''}`}
                      onMouseEnter={() => setActiveIndex(item.flatIndex)}
                      onClick={() => handleSelect(item)}
                    >
                      <span className="cmd-item-left">
                        {Icon && <Icon size={15} aria-hidden="true" />}
                        <span>{item.label}</span>
                      </span>
                      <span className="cmd-item-right">
                        {item.hint && <span className="cmd-hint">{item.hint}</span>}
                        {isActive && <CornerDownLeft size={13} aria-hidden="true" />}
                      </span>
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        <div className="cmd-footer">
          <span>↑↓ Navigate</span>
          <span>↵ Select</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  )
}
