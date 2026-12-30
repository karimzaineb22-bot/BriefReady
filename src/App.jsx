import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Clock,
  Copy,
  Eye,
  FilePlus2,
  FolderOpen,
  History,
  LayoutDashboard,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
} from 'lucide-react'
import { analyseRequest, checkBackendStatus } from './services/api'
import {
  EMPTY_BRIEF,
  deriveTitleFromRequest,
  downloadTextFile,
  formatBriefText,
  slugifyFilename,
} from './utils/briefFormatters'
import { getBriefStatus, getBriefStatusMeta } from './utils/briefStatus'
import {
  createHistoryEntry,
  loadAnalysisHistory,
  loadSavedBriefs,
  loadSidebarCollapsed,
  normalizeSavedChecklist,
  saveAnalysisHistory,
  saveBriefsList,
  saveSidebarCollapsed,
} from './utils/storage'
import {
  applyTheme,
  getSystemTheme,
  loadThemePreference,
  saveThemePreference,
} from './utils/theme'
import { Sidebar } from './components/layout/Sidebar'
import { TopBar } from './components/layout/TopBar'
import { Modal } from './components/ui/Modal'
import { ToastStack } from './components/ui/ToastStack'
import { CommandPalette } from './components/ui/CommandPalette'
import { VersionHistoryModal } from './components/analysis/VersionHistoryModal'
import { OverviewView } from './views/OverviewView'
import { WorkspaceView } from './views/WorkspaceView'
import { ClientPreviewView } from './views/ClientPreviewView'
import { SavedBriefsView } from './views/SavedBriefsView'
import { HistoryView } from './views/HistoryView'

const MAX_VERSIONS_PER_BRIEF = 20

function normalizeChecklistSignature(items) {
  if (!Array.isArray(items)) return '[]'
  return JSON.stringify([...items].map(String).sort())
}

function App() {
  const [activeView, setActiveView] = useState('overview')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => loadSidebarCollapsed())
  const [theme, setTheme] = useState(() => loadThemePreference())
  const [systemTheme, setSystemTheme] = useState(() => getSystemTheme())
  const [backendStatus, setBackendStatus] = useState('checking')
  const isSubmittingRef = useRef(false)

  const resolvedTheme = theme === 'system' ? systemTheme : theme

  // Workspace state
  const [request, setRequest] = useState('')
  const [submittedRequest, setSubmittedRequest] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [activeTab, setActiveTab] = useState('confirmed')
  const [checkedItems, setCheckedItems] = useState([])
  const [briefText, setBriefText] = useState(EMPTY_BRIEF)
  const [briefStatus, setBriefStatus] = useState('draft')
  const [briefRevision, setBriefRevision] = useState(0)
  const [composerCollapsed, setComposerCollapsed] = useState(false)
  const [scrollToResultsTick, setScrollToResultsTick] = useState(0)

  // Active saved brief tracking (enables in-place updates, status sync & version history)
  const [activeBriefId, setActiveBriefId] = useState(null)
  const [activeBriefTitle, setActiveBriefTitle] = useState('')
  const [savedSnapshot, setSavedSnapshot] = useState({
    request: '',
    briefText: EMPTY_BRIEF,
    checklistSig: '[]',
    status: 'draft',
  })

  // Persisted state
  const [savedBriefs, setSavedBriefs] = useState(() => loadSavedBriefs())
  const [history, setHistory] = useState(() => loadAnalysisHistory())

  // Modals, overlays & notifications
  const [toasts, setToasts] = useState([])
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [versionModalOpen, setVersionModalOpen] = useState(false)
  const [saveModalTarget, setSaveModalTarget] = useState(null)
  const [saveTitleInput, setSaveTitleInput] = useState('')
  const [saveTitleError, setSaveTitleError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteHistoryTarget, setDeleteHistoryTarget] = useState(null)
  const [clearHistoryOpen, setClearHistoryOpen] = useState(false)
  const [discardDialog, setDiscardDialog] = useState(null)

  const activeSavedBrief = useMemo(
    () =>
      activeBriefId !== null
        ? savedBriefs.find((item) => item.id === activeBriefId) || null
        : null,
    [savedBriefs, activeBriefId]
  )

  const activeVersions = useMemo(
    () => (Array.isArray(activeSavedBrief?.versions) ? activeSavedBrief.versions : []),
    [activeSavedBrief]
  )

  const currentChecklistSig = useMemo(
    () => normalizeChecklistSignature(checkedItems),
    [checkedItems]
  )

  const isDirty = useMemo(() => {
    const requestChanged =
      request.trim() !== (savedSnapshot.request || '').trim()
    const briefChanged = briefText !== savedSnapshot.briefText
    const checklistChanged = currentChecklistSig !== savedSnapshot.checklistSig
    const statusChanged = briefStatus !== savedSnapshot.status
    return requestChanged || briefChanged || checklistChanged || statusChanged
  }, [request, briefText, currentChecklistSig, briefStatus, savedSnapshot])

  const hasActiveWork = Boolean(
    request.trim() || submittedRequest.trim() || analysis
  )
  const hasPreviewableBrief = Boolean(
    submittedRequest.trim() || analysis || (briefText && briefText !== EMPTY_BRIEF)
  )

  // Apply theme preference and listen to OS theme changes when set to "system"
  useEffect(() => {
    applyTheme(theme)
    saveThemePreference(theme)

    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return undefined
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleOsChange = () => {
      setSystemTheme(mediaQuery.matches ? 'dark' : 'light')
      applyTheme('system')
    }
    mediaQuery.addEventListener('change', handleOsChange)
    return () => mediaQuery.removeEventListener('change', handleOsChange)
  }, [theme])

  // Global Cmd/Ctrl + K command palette shortcut
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    document.addEventListener('keydown', handleGlobalKey)
    return () => document.removeEventListener('keydown', handleGlobalKey)
  }, [])

  const handleToggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      saveSidebarCollapsed(next)
      return next
    })
  }, [])

  const addToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-2), { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 3600)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const checkHealth = useCallback(async (showFeedback = false) => {
    setBackendStatus('checking')
    const ok = await checkBackendStatus()
    setBackendStatus(ok ? 'online' : 'offline')
    if (showFeedback) {
      addToast(
        ok
          ? 'Connected to BriefReady backend API.'
          : 'Backend still unreachable on http://127.0.0.1:5000.',
        ok ? 'success' : 'error'
      )
    }
  }, [addToast])

  useEffect(() => {
    let cancelled = false
    checkBackendStatus().then((ok) => {
      if (!cancelled) {
        setBackendStatus(ok ? 'online' : 'offline')
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const navigate = useCallback((view) => {
    setActiveView(view)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const confirmIfNeeded = useCallback((action, options) => {
    if (!options.when) {
      action()
      return
    }
    setDiscardDialog({
      title: options.title,
      subtitle: options.subtitle,
      body: options.body,
      confirmLabel: options.confirmLabel || 'Discard & Continue',
      onConfirm: () => {
        setDiscardDialog(null)
        action()
      },
    })
  }, [])

  const persistSavedBriefs = useCallback((updated) => {
    setSavedBriefs(updated)
    if (!saveBriefsList(updated)) {
      addToast('Could not save. Browser storage may be full.', 'error')
      return false
    }
    return true
  }, [addToast])

  const persistHistory = useCallback((updated) => {
    setHistory(updated)
    saveAnalysisHistory(updated)
  }, [])

  const handleAnalyse = async () => {
    if (isSubmittingRef.current) return
    const trimmed = request.trim()
    if (!trimmed) {
      setError('Please paste a project request first.')
      return
    }
    if (trimmed.length < 20) {
      setError('Please provide at least 20 characters so the AI has enough context.')
      return
    }

    isSubmittingRef.current = true
    setError('')
    setLoading(true)
    setAnalysis(null)
    setSubmittedRequest(trimmed)
    setActiveTab('confirmed')
    setCheckedItems([])
    setActiveView('workspace')
    setComposerCollapsed(false)

    try {
      const result = await analyseRequest(trimmed)
      const generatedBrief = formatBriefText(result.brief)

      setAnalysis(result)
      setBriefText(generatedBrief)
      setBriefRevision((rev) => rev + 1)
      setComposerCollapsed(true)
      setScrollToResultsTick((tick) => tick + 1)
      setBackendStatus('online')

      if (activeBriefId === null) {
        setBriefStatus('draft')
        setSavedSnapshot({
          request: trimmed,
          briefText: generatedBrief,
          checklistSig: '[]',
          status: 'draft',
        })
      }

      const entry = createHistoryEntry({
        request: trimmed,
        analysis: result,
        brief: generatedBrief,
      })
      persistHistory([entry, ...history])
      addToast('Analysis complete! Review requirements and quotes below.', 'success')
    } catch (err) {
      const message = err.message || 'Something went wrong. Please try again.'
      setError(message)
      if (message.toLowerCase().includes('cannot connect')) {
        setBackendStatus('offline')
      }
      addToast(message, 'error')
    } finally {
      isSubmittingRef.current = false
      setLoading(false)
    }
  }

  const performClear = useCallback(() => {
    setRequest('')
    setSubmittedRequest('')
    setError('')
    setAnalysis(null)
    setCheckedItems([])
    setBriefText(EMPTY_BRIEF)
    setBriefStatus('draft')
    setBriefRevision((rev) => rev + 1)
    setActiveBriefId(null)
    setActiveBriefTitle('')
    setComposerCollapsed(false)
    setSavedSnapshot({
      request: '',
      briefText: EMPTY_BRIEF,
      checklistSig: '[]',
      status: 'draft',
    })
  }, [])

  const handleRequestClear = () => {
    if (loading) return
    confirmIfNeeded(performClear, {
      when: hasActiveWork,
      title: 'Clear current workspace?',
      subtitle: 'This will remove the current client request, analysis, and draft.',
      body: isDirty
        ? 'You have unsaved changes. Clearing will permanently discard them.'
        : 'Your current analysis view will be cleared so you can start fresh.',
      confirmLabel: 'Clear Workspace',
    })
  }

  const handleStartNew = useCallback(() => {
    confirmIfNeeded(
      () => {
        performClear()
        navigate('workspace')
      },
      {
        when: isDirty || Boolean(analysis),
        title: isDirty ? 'Discard unsaved changes?' : 'Start a new brief?',
        subtitle: isDirty
          ? 'You have unsaved edits in your current brief workspace.'
          : 'This will clear the current analysis from the workspace.',
        body: activeBriefTitle
          ? `Starting a new brief will close “${activeBriefTitle}”. Saved briefs remain safe in My Briefs.`
          : 'Save your current work to My Briefs first if you want to keep it.',
        confirmLabel: isDirty ? 'Discard & Start New' : 'Start New Brief',
      }
    )
  }, [activeBriefTitle, analysis, confirmIfNeeded, isDirty, navigate, performClear])

  const handleStartWithSample = (sampleText) => {
    const applySample = () => {
      performClear()
      setRequest(sampleText)
      setError('')
      navigate('workspace')
      addToast('Sample prompt loaded. Click “Analyse Request” to run the AI.', 'info')
    }

    confirmIfNeeded(applySample, {
      when: isDirty || Boolean(analysis),
      title: 'Replace current workspace?',
      subtitle: 'Loading a sample prompt will replace your active request and results.',
      body: isDirty
        ? 'You have unsaved changes that will be lost if you continue.'
        : 'Saved briefs in My Briefs will not be affected.',
      confirmLabel: 'Load Sample Prompt',
    })
  }

  const handleToggleCheck = (key, idx) => {
    setCheckedItems((prev) => {
      const hasKey = prev.includes(key)
      const hasIdx = prev.includes(idx)
      if (hasKey || hasIdx) {
        return prev.filter((item) => item !== key && item !== idx)
      }
      return [...prev, key]
    })
  }

  const handleCopyText = useCallback(async (text, successMsg = 'Copied to clipboard!') => {
    try {
      await navigator.clipboard.writeText(text)
      addToast(successMsg, 'success')
    } catch {
      addToast('Copy failed. Please select and copy manually.', 'error')
    }
  }, [addToast])

  const handleExportFile = (content, ext, mimeType, titleOverride) => {
    const titleForFile =
      titleOverride || activeBriefTitle || deriveTitleFromRequest(submittedRequest)
    const baseName = slugifyFilename(titleForFile)
    downloadTextFile(`${baseName}.${ext}`, content, mimeType)
    addToast(`Downloaded ${baseName}.${ext}`, 'success')
  }

  const handlePrintBrief = (isPdf = false) => {
    const prevTitle = document.title
    const docName =
      activeBriefTitle?.trim() || deriveTitleFromRequest(submittedRequest) || 'Project Brief'
    document.title = `${docName} — BriefReady`
    if (isPdf) {
      addToast('Select “Save as PDF” as the destination in the print dialog.', 'info')
    }
    setTimeout(() => {
      window.print()
      setTimeout(() => {
        document.title = prevTitle
      }, 300)
    }, 60)
  }

  const handleResetToAiDraft = () => {
    if (!analysis?.brief) return
    const aiText = formatBriefText(analysis.brief)
    setBriefText(aiText)
    setBriefRevision((rev) => rev + 1)
    addToast('Restored brief to the original AI draft.', 'info')
  }

  const handleUpdateSavedStatus = (id, nextStatus) => {
    const existing = savedBriefs.find((item) => item.id === id)
    if (!existing) return
    const safeStatus = getBriefStatus(nextStatus)
    if (getBriefStatus(existing) === safeStatus) return

    const now = new Date()
    const updatedList = savedBriefs.map((item) =>
      item.id === id
        ? { ...item, status: safeStatus, updatedAt: now.toISOString() }
        : item
    )
    if (persistSavedBriefs(updatedList)) {
      if (id === activeBriefId) {
        setBriefStatus(safeStatus)
        setSavedSnapshot((prev) => ({ ...prev, status: safeStatus }))
      }
      addToast(
        `Marked “${existing.title}” as ${getBriefStatusMeta(safeStatus).label}.`,
        'success'
      )
    }
  }

  const handleWorkspaceStatusChange = (nextStatus) => {
    const safeStatus = getBriefStatus(nextStatus)
    setBriefStatus(safeStatus)
    if (activeBriefId !== null) {
      handleUpdateSavedStatus(activeBriefId, safeStatus)
    }
  }

  const openSaveModal = (target, mode = 'create') => {
    const sourceRequest = target?.request || submittedRequest
    if (!sourceRequest) {
      addToast('Please analyse a project request before saving.', 'error')
      return
    }
    const baseTitle =
      mode === 'copy' && activeBriefTitle
        ? `${activeBriefTitle} (Copy)`
        : deriveTitleFromRequest(sourceRequest)

    setSaveModalTarget({
      mode,
      request: target?.request ?? submittedRequest,
      brief: target?.brief ?? briefText,
      checklist: target?.checklist ?? checkedItems,
      analysis: target?.analysis ?? analysis,
      status: target?.status ?? briefStatus,
      isWorkspaceSave: !target,
    })
    setSaveTitleInput(baseTitle)
    setSaveTitleError('')
  }

  const handleSaveCurrentBrief = () => {
    if (!submittedRequest) {
      addToast('Please analyse a project request before saving.', 'error')
      return
    }

    if (activeBriefId !== null) {
      const existing = savedBriefs.find((item) => item.id === activeBriefId)
      if (existing) {
        const existingChecklistSig = normalizeChecklistSignature(
          normalizeSavedChecklist(existing)
        )
        const contentChanged =
          (existing.brief || '') !== briefText ||
          (existing.request || '').trim() !== submittedRequest.trim() ||
          existingChecklistSig !== currentChecklistSig
        const statusChanged = getBriefStatus(existing) !== briefStatus

        if (!contentChanged && !statusChanged) {
          addToast('No changes to save — brief is already up to date.', 'info')
          return
        }

        const now = new Date()
        let nextVersions = Array.isArray(existing.versions) ? existing.versions : []

        // Snapshot previous version only when content meaningfully changed
        if (contentChanged) {
          const maxNum = nextVersions.reduce(
            (max, v) => Math.max(max, v.version || 0),
            0
          )
          const snapshot = {
            version: maxNum + 1,
            savedAt: existing.updatedAt || existing.createdAt || now.toISOString(),
            brief: existing.brief || EMPTY_BRIEF,
            request: existing.request || '',
            checklist: normalizeSavedChecklist(existing),
            analysis: existing.analysis || null,
            status: getBriefStatus(existing),
          }
          nextVersions = [snapshot, ...nextVersions].slice(0, MAX_VERSIONS_PER_BRIEF)
        }

        const updatedBrief = {
          ...existing,
          request: submittedRequest,
          brief: briefText,
          checklist: checkedItems,
          analysis: analysis || null,
          status: briefStatus,
          versions: nextVersions,
          updatedAt: now.toISOString(),
          date: now.toLocaleString(),
        }
        const updatedList = savedBriefs.map((item) =>
          item.id === activeBriefId ? updatedBrief : item
        )
        if (persistSavedBriefs(updatedList)) {
          setSavedSnapshot({
            request: submittedRequest,
            briefText,
            checklistSig: currentChecklistSig,
            status: briefStatus,
          })
          addToast(
            contentChanged
              ? `Saved changes to “${existing.title}” (previous version preserved).`
              : `Updated status on “${existing.title}”.`,
            'success'
          )
        }
        return
      }
    }

    openSaveModal(null, 'create')
  }

  const handleRestoreVersion = (versionEntry) => {
    if (!activeBriefId || !activeSavedBrief || !versionEntry) return
    const now = new Date()
    const currentVersions = Array.isArray(activeSavedBrief.versions)
      ? activeSavedBrief.versions
      : []
    const maxNum = currentVersions.reduce(
      (max, v) => Math.max(max, v.version || 0),
      0
    )

    // Preserve the current version before restoring so nothing is lost
    const backupSnapshot = {
      version: maxNum + 1,
      savedAt: activeSavedBrief.updatedAt || activeSavedBrief.createdAt || now.toISOString(),
      brief: activeSavedBrief.brief || EMPTY_BRIEF,
      request: activeSavedBrief.request || '',
      checklist: normalizeSavedChecklist(activeSavedBrief),
      analysis: activeSavedBrief.analysis || null,
      status: getBriefStatus(activeSavedBrief),
    }

    const restoredChecklist = normalizeSavedChecklist(versionEntry)
    const restoredStatus = getBriefStatus(versionEntry)
    const restoredBrief = {
      ...activeSavedBrief,
      brief: versionEntry.brief || EMPTY_BRIEF,
      request: versionEntry.request || activeSavedBrief.request,
      checklist: restoredChecklist,
      analysis: versionEntry.analysis || activeSavedBrief.analysis,
      status: restoredStatus,
      versions: [backupSnapshot, ...currentVersions].slice(0, MAX_VERSIONS_PER_BRIEF),
      updatedAt: now.toISOString(),
      date: now.toLocaleString(),
    }

    const updatedList = savedBriefs.map((item) =>
      item.id === activeBriefId ? restoredBrief : item
    )

    if (persistSavedBriefs(updatedList)) {
      setRequest(restoredBrief.request || '')
      setSubmittedRequest(restoredBrief.request || '')
      setBriefText(restoredBrief.brief)
      setBriefStatus(restoredStatus)
      setCheckedItems(restoredChecklist)
      setAnalysis(restoredBrief.analysis || null)
      setBriefRevision((rev) => rev + 1)
      setSavedSnapshot({
        request: restoredBrief.request || '',
        briefText: restoredBrief.brief,
        checklistSig: normalizeChecklistSignature(restoredChecklist),
        status: restoredStatus,
      })
      setVersionModalOpen(false)
      addToast(`Restored version v${versionEntry.version}.`, 'success')
    }
  }

  const handleConfirmSave = (e) => {
    e?.preventDefault()
    const title = saveTitleInput.trim()
    if (!title) {
      setSaveTitleError('Please enter a project title before saving.')
      return
    }
    setSaveTitleError('')

    const now = new Date()
    const statusToSave = getBriefStatus(saveModalTarget.status)
    const newBrief = {
      id: now.getTime(),
      title,
      status: statusToSave,
      versions: [],
      request: saveModalTarget.request,
      brief: saveModalTarget.brief,
      checklist: saveModalTarget.checklist || [],
      analysis: saveModalTarget.analysis || null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      date: now.toLocaleString(),
    }

    if (persistSavedBriefs([newBrief, ...savedBriefs])) {
      if (saveModalTarget.isWorkspaceSave) {
        setActiveBriefId(newBrief.id)
        setActiveBriefTitle(newBrief.title)
        setBriefStatus(statusToSave)
        setSavedSnapshot({
          request: saveModalTarget.request,
          briefText: saveModalTarget.brief,
          checklistSig: normalizeChecklistSignature(saveModalTarget.checklist || []),
          status: statusToSave,
        })
      }
      addToast(
        saveModalTarget.mode === 'copy'
          ? `Saved new copy “${title}”.`
          : `“${title}” saved to My Briefs.`,
        'success'
      )
    }
    setSaveModalTarget(null)
    setSaveTitleInput('')
  }

  const loadSavedBriefIntoWorkspace = (saved, targetView = 'workspace') => {
    const loadedRequest = saved.request || ''
    const loadedBrief = saved.brief || EMPTY_BRIEF
    const loadedChecklist = normalizeSavedChecklist(saved)
    const loadedStatus = getBriefStatus(saved)

    setRequest(loadedRequest)
    setSubmittedRequest(loadedRequest)
    setBriefText(loadedBrief)
    setBriefStatus(loadedStatus)
    setBriefRevision((rev) => rev + 1)
    setCheckedItems(loadedChecklist)
    setAnalysis(saved.analysis || null)
    setActiveBriefId(saved.id)
    setActiveBriefTitle(saved.title || '')
    setActiveTab('confirmed')
    setError('')
    setComposerCollapsed(Boolean(saved.analysis))
    setSavedSnapshot({
      request: loadedRequest,
      briefText: loadedBrief,
      checklistSig: normalizeChecklistSignature(loadedChecklist),
      status: loadedStatus,
    })
    navigate(targetView)
    if (targetView === 'workspace') {
      addToast(`Opened “${saved.title}”.`, 'info')
    }
  }

  const handleOpenSavedBrief = (saved) => {
    if (saved.id === activeBriefId && activeView !== 'workspace') {
      navigate('workspace')
      return
    }
    confirmIfNeeded(() => loadSavedBriefIntoWorkspace(saved, 'workspace'), {
      when: isDirty && saved.id !== activeBriefId,
      title: 'Discard unsaved changes?',
      subtitle: 'Opening another brief will replace your unsaved workspace edits.',
      body: `Any unsaved changes will be lost before opening “${saved.title}”.`,
      confirmLabel: 'Discard & Open',
    })
  }

  const handlePreviewSavedBrief = (saved) => {
    if (saved.id === activeBriefId) {
      navigate('preview')
      return
    }
    confirmIfNeeded(() => loadSavedBriefIntoWorkspace(saved, 'preview'), {
      when: isDirty && saved.id !== activeBriefId,
      title: 'Discard unsaved changes?',
      subtitle: 'Previewing another brief will replace your unsaved workspace edits.',
      body: `Any unsaved changes will be lost before previewing “${saved.title}”.`,
      confirmLabel: 'Discard & Preview',
    })
  }

  const loadHistoryEntryIntoWorkspace = (entry) => {
    const loadedRequest = entry.request || ''
    const loadedBrief = entry.brief || formatBriefText(entry.analysis?.brief)

    setRequest(loadedRequest)
    setSubmittedRequest(loadedRequest)
    setBriefText(loadedBrief)
    setBriefStatus('draft')
    setBriefRevision((rev) => rev + 1)
    setCheckedItems([])
    setAnalysis(entry.analysis || null)
    setActiveBriefId(null)
    setActiveBriefTitle('')
    setActiveTab('confirmed')
    setError('')
    setComposerCollapsed(Boolean(entry.analysis))
    setSavedSnapshot({
      request: loadedRequest,
      briefText: loadedBrief,
      checklistSig: '[]',
      status: 'draft',
    })
    navigate('workspace')
    addToast('Loaded analysis from history.', 'info')
  }

  const handleOpenHistoryEntry = (entry) => {
    confirmIfNeeded(() => loadHistoryEntryIntoWorkspace(entry), {
      when: isDirty,
      title: 'Discard unsaved changes?',
      subtitle: 'Loading this history entry will replace your unsaved workspace edits.',
      body: 'Save your current brief first if you want to keep your edits.',
      confirmLabel: 'Discard & Re-open',
    })
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    const updated = savedBriefs.filter((item) => item.id !== deleteTarget.id)
    if (persistSavedBriefs(updated)) {
      if (deleteTarget.id === activeBriefId) {
        setActiveBriefId(null)
        setActiveBriefTitle('')
      }
      addToast(`Deleted “${deleteTarget.title}”.`, 'info')
    }
    setDeleteTarget(null)
  }

  const handleConfirmDeleteHistoryEntry = () => {
    if (!deleteHistoryTarget) return
    const updated = history.filter((item) => item.id !== deleteHistoryTarget.id)
    persistHistory(updated)
    setDeleteHistoryTarget(null)
    addToast('History entry removed.', 'info')
  }

  const handleConfirmClearHistory = () => {
    persistHistory([])
    setClearHistoryOpen(false)
    addToast('Analysis history cleared.', 'info')
  }

  const commandItems = useMemo(() => {
    const items = [
      {
        id: 'nav-overview',
        group: 'Navigation',
        label: 'Go to Overview',
        keywords: 'dashboard home stats',
        icon: LayoutDashboard,
        onSelect: () => navigate('overview'),
      },
      {
        id: 'nav-workspace',
        group: 'Navigation',
        label: 'Go to New Brief Workspace',
        keywords: 'editor analyse request',
        icon: FilePlus2,
        onSelect: () => navigate('workspace'),
      },
      {
        id: 'nav-saved',
        group: 'Navigation',
        label: 'Go to My Briefs',
        keywords: 'saved library',
        icon: FolderOpen,
        hint: savedBriefs.length > 0 ? String(savedBriefs.length) : undefined,
        onSelect: () => navigate('saved'),
      },
      {
        id: 'nav-history',
        group: 'Navigation',
        label: 'Go to Analysis History',
        keywords: 'past runs log',
        icon: Clock,
        hint: history.length > 0 ? String(history.length) : undefined,
        onSelect: () => navigate('history'),
      },
      {
        id: 'action-new',
        group: 'Actions',
        label: 'New Analysis / Brief',
        keywords: 'create start reset',
        icon: FilePlus2,
        onSelect: handleStartNew,
      },
    ]

    if (hasPreviewableBrief) {
      items.push(
        {
          id: 'action-preview',
          group: 'Actions',
          label: 'Preview Client Brief',
          keywords: 'pdf print document share',
          icon: Eye,
          onSelect: () => navigate('preview'),
        },
        {
          id: 'action-copy-brief',
          group: 'Actions',
          label: 'Copy Brief to Clipboard',
          keywords: 'clipboard share',
          icon: Copy,
          onSelect: () => handleCopyText(briefText, 'Project brief copied to clipboard!'),
        }
      )
    }

    if (activeBriefId !== null) {
      items.push({
        id: 'action-versions',
        group: 'Actions',
        label: 'Open Version History',
        keywords: 'restore previous snapshots',
        icon: History,
        hint: activeVersions.length > 0 ? `${activeVersions.length} saved` : undefined,
        onSelect: () => setVersionModalOpen(true),
      })
    }

    items.push(
      {
        id: 'theme-light',
        group: 'Appearance',
        label: 'Switch to Light Mode',
        keywords: 'theme bright alabaster',
        icon: Sun,
        hint: theme === 'light' ? 'Active' : undefined,
        onSelect: () => setTheme('light'),
      },
      {
        id: 'theme-dark',
        group: 'Appearance',
        label: 'Switch to Dark Mode',
        keywords: 'theme night dark',
        icon: Moon,
        hint: theme === 'dark' ? 'Active' : undefined,
        onSelect: () => setTheme('dark'),
      },
      {
        id: 'theme-system',
        group: 'Appearance',
        label: 'Use System Theme',
        keywords: 'theme auto os',
        icon: Monitor,
        hint: theme === 'system' ? 'Active' : undefined,
        onSelect: () => setTheme('system'),
      },
      {
        id: 'layout-sidebar',
        group: 'Layout',
        label: sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar',
        keywords: 'navigation rail toggle',
        icon: sidebarCollapsed ? PanelLeftOpen : PanelLeftClose,
        onSelect: handleToggleSidebarCollapse,
      }
    )

    return items
  }, [
    activeBriefId,
    activeVersions.length,
    briefText,
    handleCopyText,
    handleStartNew,
    handleToggleSidebarCollapse,
    hasPreviewableBrief,
    history.length,
    navigate,
    savedBriefs.length,
    sidebarCollapsed,
    theme,
  ])

  const effectivePreviewTitle =
    activeBriefTitle?.trim() || deriveTitleFromRequest(submittedRequest) || 'Project Brief'

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-is-collapsed' : ''}`}>
      <Sidebar
        activeView={activeView === 'preview' ? 'workspace' : activeView}
        onNavigate={navigate}
        savedCount={savedBriefs.length}
        historyCount={history.length}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebarCollapse}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-column">
        <TopBar
          activeView={activeView}
          backendStatus={backendStatus}
          onRetryHealth={() => checkHealth(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          theme={theme}
          resolvedTheme={resolvedTheme}
          onThemeChange={setTheme}
        />

        <main className="content-container">
          {activeView === 'overview' && (
            <OverviewView
              savedBriefs={savedBriefs}
              history={history}
              onStartNew={handleStartNew}
              onStartWithSample={handleStartWithSample}
              onNavigate={navigate}
              onOpenSaved={handleOpenSavedBrief}
              onOpenHistory={handleOpenHistoryEntry}
            />
          )}

          {activeView === 'workspace' && (
            <WorkspaceView
              request={request}
              onRequestChange={(value) => {
                setRequest(value)
                if (error) setError('')
              }}
              submittedRequest={submittedRequest}
              loading={loading}
              error={error}
              analysis={analysis}
              briefText={briefText}
              briefRevision={briefRevision}
              activeBriefId={activeBriefId}
              activeBriefTitle={activeBriefTitle}
              briefStatus={briefStatus}
              onBriefStatusChange={handleWorkspaceStatusChange}
              versionCount={activeVersions.length}
              isDirty={isDirty}
              composerCollapsed={composerCollapsed}
              onComposerCollapsedChange={setComposerCollapsed}
              scrollToResultsTick={scrollToResultsTick}
              onBriefTextChange={setBriefText}
              onOpenPreview={() => navigate('preview')}
              onOpenVersionHistory={() => setVersionModalOpen(true)}
              checkedItems={checkedItems}
              onToggleCheck={handleToggleCheck}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onAnalyse={handleAnalyse}
              onClear={handleRequestClear}
              onSave={handleSaveCurrentBrief}
              onSaveAsCopy={() => openSaveModal(null, 'copy')}
              onResetToAiDraft={handleResetToAiDraft}
              onCopyText={handleCopyText}
              onExportFile={handleExportFile}
              backendStatus={backendStatus}
              onRetryHealth={() => checkHealth(true)}
            />
          )}

          {activeView === 'preview' && (
            <ClientPreviewView
              title={effectivePreviewTitle}
              status={briefStatus}
              briefText={briefText}
              analysis={analysis}
              checkedItems={checkedItems}
              updatedAt={activeSavedBrief?.updatedAt || activeSavedBrief?.createdAt}
              onBack={() => navigate('workspace')}
              onCopy={() => handleCopyText(briefText, 'Project brief copied to clipboard!')}
              onPrint={() => handlePrintBrief(false)}
              onExportPdf={() => handlePrintBrief(true)}
            />
          )}

          {activeView === 'saved' && (
            <SavedBriefsView
              savedBriefs={savedBriefs}
              onOpenBrief={handleOpenSavedBrief}
              onPreviewBrief={handlePreviewSavedBrief}
              onCopyBrief={(saved) =>
                handleCopyText(saved.brief, `Copied “${saved.title}”.`)
              }
              onStatusChange={handleUpdateSavedStatus}
              onRequestDelete={setDeleteTarget}
              onStartNew={handleStartNew}
            />
          )}

          {activeView === 'history' && (
            <HistoryView
              history={history}
              savedBriefs={savedBriefs}
              onOpenEntry={handleOpenHistoryEntry}
              onSaveEntry={(entry) =>
                openSaveModal(
                  {
                    request: entry.request,
                    brief: entry.brief || formatBriefText(entry.analysis?.brief),
                    checklist: [],
                    analysis: entry.analysis,
                    status: 'draft',
                  },
                  'create'
                )
              }
              onRequestDeleteEntry={setDeleteHistoryTarget}
              onRequestClearHistory={() => setClearHistoryOpen(true)}
              onStartNew={handleStartNew}
            />
          )}
        </main>

        <footer className="app-footer no-print">
          <span>BRIEFREADY · Clarity before commitment.</span>
          <span>Press Ctrl/⌘+K for commands · Data stays in your browser</span>
        </footer>
      </div>

      <CommandPalette
        open={paletteOpen}
        commands={commandItems}
        onClose={() => setPaletteOpen(false)}
      />

      <VersionHistoryModal
        open={versionModalOpen}
        briefTitle={activeBriefTitle}
        versions={activeVersions}
        onClose={() => setVersionModalOpen(false)}
        onRestoreVersion={handleRestoreVersion}
      />

      {/* Save Brief Modal */}
      <Modal
        open={Boolean(saveModalTarget)}
        title={
          saveModalTarget?.mode === 'copy'
            ? 'Save as new copy'
            : 'Save project brief'
        }
        subtitle={
          saveModalTarget?.mode === 'copy'
            ? 'Creates a separate brief in My Briefs without modifying the original.'
            : 'Give this brief a clear name so you can find it quickly in My Briefs.'
        }
        onClose={() => setSaveModalTarget(null)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSaveModalTarget(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="save-brief-form"
              className="btn btn-primary"
            >
              {saveModalTarget?.mode === 'copy' ? 'Save Copy' : 'Save Brief'}
            </button>
          </>
        }
      >
        <form id="save-brief-form" onSubmit={handleConfirmSave}>
          <label className="field-label" htmlFor="save-brief-title-input">
            Brief Title
          </label>
          <input
            id="save-brief-title-input"
            type="text"
            className="field-input"
            value={saveTitleInput}
            onChange={(e) => {
              setSaveTitleInput(e.target.value)
              if (saveTitleError) setSaveTitleError('')
            }}
            placeholder="e.g., Artisan Bakery Website Redesign"
            autoFocus
            maxLength={120}
            aria-invalid={Boolean(saveTitleError)}
            aria-describedby={saveTitleError ? 'save-brief-title-error' : undefined}
          />
          {saveTitleError && (
            <p className="field-error" id="save-brief-title-error" role="alert">
              {saveTitleError}
            </p>
          )}
        </form>
      </Modal>

      {/* Discard / Clear Confirmation Modal */}
      <Modal
        open={Boolean(discardDialog)}
        title={discardDialog?.title || 'Discard current work?'}
        subtitle={discardDialog?.subtitle}
        onClose={() => setDiscardDialog(null)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDiscardDialog(null)}
            >
              Keep Editing
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={discardDialog?.onConfirm}
            >
              {discardDialog?.confirmLabel || 'Discard'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          {discardDialog?.body}
        </p>
      </Modal>

      {/* Delete Brief Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        title="Delete saved brief?"
        subtitle="This removes the brief and its version history from browser storage."
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={handleConfirmDelete}
            >
              Delete Brief
            </button>
          </>
        }
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          You are about to permanently remove{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            {deleteTarget?.title}
          </strong>
          .
        </p>
      </Modal>

      {/* Delete Single History Entry Modal */}
      <Modal
        open={Boolean(deleteHistoryTarget)}
        title="Delete history entry?"
        subtitle="Saved briefs in My Briefs will not be affected."
        onClose={() => setDeleteHistoryTarget(null)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDeleteHistoryTarget(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={handleConfirmDeleteHistoryEntry}
            >
              Delete Entry
            </button>
          </>
        }
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Remove this recorded analysis from your history log?
        </p>
      </Modal>

      {/* Clear History Confirmation Modal */}
      <Modal
        open={clearHistoryOpen}
        title="Clear analysis history?"
        subtitle="Saved briefs in My Briefs will not be affected."
        onClose={() => setClearHistoryOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setClearHistoryOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={handleConfirmClearHistory}
            >
              Clear History
            </button>
          </>
        }
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          All {history.length} recorded analysis entries will be removed from this browser.
        </p>
      </Modal>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}

export default App
