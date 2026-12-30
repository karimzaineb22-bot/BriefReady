import { useEffect, useState } from 'react'
import { History, RotateCcw, X } from 'lucide-react'
import { formatFullDate } from '../../utils/briefFormatters'
import { getBriefStatusMeta } from '../../utils/briefStatus'
import { StatusBadge } from '../ui/StatusBadge'

export function VersionHistoryModal({
  open,
  briefTitle,
  versions,
  onClose,
  onRestoreVersion,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [confirmRestore, setConfirmRestore] = useState(false)

  useEffect(() => {
    if (!open) return undefined

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (confirmRestore) {
          setConfirmRestore(false)
        } else {
          onClose?.()
        }
      }
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKey)

    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKey)
    }
  }, [open, onClose, confirmRestore])

  if (!open) return null

  const sortedVersions = [...(versions || [])].sort(
    (a, b) => (b.version || 0) - (a.version || 0)
  )
  const safeIndex =
    sortedVersions.length > 0
      ? Math.min(selectedIndex, sortedVersions.length - 1)
      : 0
  const activeVersion = sortedVersions[safeIndex] || null

  const handleClose = () => {
    setConfirmRestore(false)
    setSelectedIndex(0)
    onClose?.()
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
    >
      <div className="modal-card version-modal-card">
        <div className="modal-header">
          <div>
            <h3 className="modal-title" id="version-modal-title">
              Version history
            </h3>
            <p className="modal-subtitle">
              {briefTitle
                ? `Previous saved snapshots for “${briefTitle}”.`
                : 'Previous saved snapshots for this brief.'}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={handleClose}
            aria-label="Close version history"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body version-modal-body">
          {sortedVersions.length === 0 ? (
            <div className="empty-state compact">
              <div className="empty-icon">
                <History size={20} />
              </div>
              <h4 className="empty-title">No previous versions yet</h4>
              <p className="empty-desc">
                Whenever you save meaningful edits to this brief, the prior snapshot is automatically preserved here.
              </p>
            </div>
          ) : (
            <div className="version-split">
              <div className="version-list" role="listbox" aria-label="Saved versions">
                {sortedVersions.map((ver, idx) => {
                  const statusMeta = getBriefStatusMeta(ver.status)
                  const isActive = idx === safeIndex
                  return (
                    <button
                      key={`${ver.version}-${ver.savedAt}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      className={`version-item${isActive ? ' active' : ''}`}
                      onClick={() => {
                        setSelectedIndex(idx)
                        setConfirmRestore(false)
                      }}
                    >
                      <div className="version-item-top">
                        <span className="version-number tabular-nums">
                          v{ver.version}
                        </span>
                        <StatusBadge tone={statusMeta.tone}>
                          {statusMeta.label}
                        </StatusBadge>
                      </div>
                      <div className="version-date">
                        {formatFullDate(ver.savedAt)}
                      </div>
                    </button>
                  )
                })}
              </div>

              {activeVersion && (
                <div className="version-preview">
                  <div className="version-preview-head">
                    <strong>Version {activeVersion.version} snapshot</strong>
                    <span className="version-date">
                      {formatFullDate(activeVersion.savedAt)}
                    </span>
                  </div>
                  <pre className="version-preview-content">
                    {activeVersion.brief}
                  </pre>

                  {confirmRestore && (
                    <div className="inline-alert warning" role="alert" style={{ marginTop: 12 }}>
                      <div style={{ flex: 1 }}>
                        Restore <strong>v{activeVersion.version}</strong>? Your current saved version will be kept in version history.
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleClose}
          >
            Close
          </button>

          {activeVersion && !confirmRestore && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setConfirmRestore(true)}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Restore v{activeVersion.version}
            </button>
          )}

          {activeVersion && confirmRestore && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmRestore(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  onRestoreVersion(activeVersion)
                  setConfirmRestore(false)
                  setSelectedIndex(0)
                }}
              >
                Confirm Restore
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
