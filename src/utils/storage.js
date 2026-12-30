const SAVED_BRIEFS_KEY = 'briefready_saved_briefs'
const ANALYSIS_HISTORY_KEY = 'briefready_analysis_history'
const SIDEBAR_COLLAPSED_KEY = 'briefready_sidebar_collapsed'
const MAX_HISTORY_ITEMS = 40

function safeReadArray(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function safeWriteArray(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function loadSavedBriefs() {
  return safeReadArray(SAVED_BRIEFS_KEY)
}

export function saveBriefsList(briefs) {
  return safeWriteArray(SAVED_BRIEFS_KEY, briefs)
}

export function loadAnalysisHistory() {
  return safeReadArray(ANALYSIS_HISTORY_KEY)
}

export function saveAnalysisHistory(entries) {
  return safeWriteArray(
    ANALYSIS_HISTORY_KEY,
    entries.slice(0, MAX_HISTORY_ITEMS)
  )
}

export function loadSidebarCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

export function saveSidebarCollapsed(collapsed) {
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(Boolean(collapsed)))
  } catch {
    // Ignore storage errors
  }
}

export function createHistoryEntry({ request, analysis, brief }) {
  const now = new Date()
  return {
    id: `hist_${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`,
    request,
    analysis,
    brief,
    createdAt: now.toISOString(),
    date: now.toLocaleString(),
  }
}

export function normalizeSavedChecklist(saved) {
  const checklist = saved?.checklist
  if (!Array.isArray(checklist)) return []
  return checklist
}
