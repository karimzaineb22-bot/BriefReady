export const THEME_STORAGE_KEY = 'briefready_theme'
export const VALID_THEMES = ['light', 'dark', 'system']

export function loadThemePreference() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return VALID_THEMES.includes(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

export function saveThemePreference(theme) {
  const safe = VALID_THEMES.includes(theme) ? theme : 'system'
  try {
    localStorage.setItem(THEME_STORAGE_KEY, safe)
  } catch {
    // Ignore storage quota errors
  }
  return safe
}

export function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export function resolveTheme(preference) {
  if (preference === 'dark') return 'dark'
  if (preference === 'light') return 'light'
  return getSystemTheme()
}

export function applyTheme(preference) {
  const resolved = resolveTheme(preference)
  document.documentElement.setAttribute('data-theme', resolved)
  document.documentElement.style.colorScheme = resolved
  return resolved
}
