import { ChevronRight, Menu, Search } from 'lucide-react'
import { BackendStatusBadge } from './BackendStatusBadge'
import { ThemeMenu } from './ThemeMenu'

const VIEW_LABELS = {
  overview: 'Overview',
  workspace: 'New Brief',
  preview: 'Client Preview',
  saved: 'My Briefs',
  history: 'Analysis History',
}

export function TopBar({
  activeView,
  backendStatus,
  onRetryHealth,
  onOpenMobileMenu,
  onOpenPalette,
  theme,
  resolvedTheme,
  onThemeChange,
}) {
  return (
    <header className="topbar no-print">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} aria-hidden="true" />
        </button>

        <div className="breadcrumb" aria-label="Breadcrumb">
          <span className="breadcrumb-root">Workspace</span>
          <ChevronRight size={13} className="breadcrumb-sep" aria-hidden="true" />
          <strong>{VIEW_LABELS[activeView] || 'Overview'}</strong>
        </div>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="cmd-trigger-btn"
          onClick={onOpenPalette}
          aria-label="Open command palette (Ctrl+K or Cmd+K)"
          title="Open command palette (Ctrl+K / Cmd+K)"
        >
          <Search size={14} aria-hidden="true" />
          <span className="cmd-trigger-label">Commands</span>
          <kbd className="cmd-trigger-kbd">⌘K</kbd>
        </button>

        <ThemeMenu
          theme={theme}
          resolvedTheme={resolvedTheme}
          onChange={onThemeChange}
        />

        <BackendStatusBadge
          status={backendStatus}
          onRetry={onRetryHealth}
        />
      </div>
    </header>
  )
}
