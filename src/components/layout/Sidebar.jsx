import { useEffect } from 'react'
import {
  Clock,
  FilePlus2,
  FolderOpen,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  X,
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'workspace', label: 'New Brief', icon: FilePlus2 },
  { id: 'saved', label: 'My Briefs', icon: FolderOpen, countKey: 'saved' },
  { id: 'history', label: 'History', icon: Clock, countKey: 'history' },
]

export function Sidebar({
  activeView,
  onNavigate,
  savedCount,
  historyCount,
  collapsed = false,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const counts = {
    saved: savedCount,
    history: historyCount,
  }

  // Handle Escape key and lock background scrolling while mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return undefined

    const handleKey = (e) => {
      if (e.key === 'Escape') onCloseMobile?.()
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKey)

    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKey)
    }
  }, [mobileOpen, onCloseMobile])

  const handleSelect = (id) => {
    onNavigate(id)
    onCloseMobile?.()
  }

  return (
    <>
      <div
        className={`sidebar-backdrop${mobileOpen ? ' visible' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={`sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' open' : ''}`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-brand">
          <div className="brand-lockup">
            <div className="brand-mark" aria-hidden="true">
              <Sparkles size={15} />
            </div>
            <div className="brand-text">
              <div className="brand-title">BriefReady</div>
              <div className="brand-subtitle">Project clarity</div>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            data-tooltip={collapsed ? 'Expand sidebar' : undefined}
          >
            {collapsed ? (
              <PanelLeftOpen size={16} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={16} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeView === item.id
            const count = item.countKey ? counts[item.countKey] : null
            const tooltipText =
              typeof count === 'number' && count > 0
                ? `${item.label} (${count})`
                : item.label

            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item${isActive ? ' active' : ''}`}
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={tooltipText}
                title={collapsed ? tooltipText : undefined}
                data-tooltip={collapsed ? tooltipText : undefined}
              >
                <span className="nav-item-left">
                  <Icon size={17} className="nav-icon" aria-hidden="true" />
                  <span className="nav-label">{item.label}</span>
                </span>
                {typeof count === 'number' && count > 0 && (
                  <span className="nav-count tabular-nums">{count}</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <p className="sidebar-footnote">Clarity before commitment.</p>
        </div>
      </aside>
    </>
  )
}
