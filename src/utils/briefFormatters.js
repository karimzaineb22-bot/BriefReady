export const EMPTY_BRIEF_FIELDS = {
  overview: '',
  deliverables: '',
  timeline: '',
  constraints: '',
  outstanding_decisions: '',
}

const DEFAULT_FALLBACK_TEXT = 'To be confirmed.'

const SECTION_DEFS = [
  { key: 'overview', label: 'Project overview' },
  { key: 'deliverables', label: 'Deliverables' },
  { key: 'timeline', label: 'Timeline' },
  { key: 'constraints', label: 'Constraints' },
  { key: 'outstanding_decisions', label: 'Outstanding decisions' },
]

export const EMPTY_BRIEF = formatBriefText(EMPTY_BRIEF_FIELDS)

function isPlaceholderValue(value) {
  if (typeof value !== 'string') return true
  const normalized = value.trim().toLowerCase().replace(/\.+$/, '')
  return !normalized || normalized === 'to be confirmed'
}

export function getItemText(item) {
  if (typeof item === 'string') return item

  return (
    item?.requirement ||
    item?.question ||
    item?.text ||
    item?.item ||
    item?.title ||
    'Details to be confirmed'
  )
}

export function getItemQuote(item) {
  if (!item || typeof item === 'string') return ''
  return (item.quote || item.evidence || '').trim()
}

export function getItemReason(item) {
  if (!item || typeof item === 'string') return ''
  return (item.reason || '').trim()
}

/**
 * Normalizes brief fields for export/display (fills empty values with "To be confirmed.").
 */
export function normalizeBriefFields(brief) {
  if (!brief || typeof brief !== 'object') {
    return {
      overview: DEFAULT_FALLBACK_TEXT,
      deliverables: DEFAULT_FALLBACK_TEXT,
      timeline: DEFAULT_FALLBACK_TEXT,
      constraints: DEFAULT_FALLBACK_TEXT,
      outstanding_decisions: DEFAULT_FALLBACK_TEXT,
    }
  }

  return {
    overview: brief.overview?.trim() || DEFAULT_FALLBACK_TEXT,
    deliverables: brief.deliverables?.trim() || DEFAULT_FALLBACK_TEXT,
    timeline: brief.timeline?.trim() || DEFAULT_FALLBACK_TEXT,
    constraints: brief.constraints?.trim() || DEFAULT_FALLBACK_TEXT,
    outstanding_decisions:
      brief.outstanding_decisions?.trim() || DEFAULT_FALLBACK_TEXT,
  }
}

/**
 * Normalizes brief fields for editable textareas (converts literal "To be confirmed." to '').
 */
export function normalizeBriefFieldsForEditing(brief) {
  if (!brief || typeof brief !== 'object') {
    return { ...EMPTY_BRIEF_FIELDS }
  }

  const clean = (val) => (isPlaceholderValue(val) ? '' : val.trim())

  return {
    overview: clean(brief.overview),
    deliverables: clean(brief.deliverables),
    timeline: clean(brief.timeline),
    constraints: clean(brief.constraints),
    outstanding_decisions: clean(brief.outstanding_decisions),
  }
}

export function areBriefFieldsEqual(a, b) {
  if (!a || !b) return false
  return SECTION_DEFS.every(
    ({ key }) => (a[key] || '').trim() === (b[key] || '').trim()
  )
}

export function formatBriefText(fields) {
  const safe = normalizeBriefFields(fields)

  return [
    'PROJECT BRIEF',
    '',
    `Project overview: ${safe.overview}`,
    '',
    `Deliverables: ${safe.deliverables}`,
    '',
    `Timeline: ${safe.timeline}`,
    '',
    `Constraints: ${safe.constraints}`,
    '',
    `Outstanding decisions: ${safe.outstanding_decisions}`,
  ].join('\n')
}

export function formatBriefMarkdown(title, fields, analysis, checkedKeys = []) {
  const safe = normalizeBriefFields(fields)
  const heading = title?.trim() || 'Project Brief'
  const lines = [
    `# ${heading}`,
    '',
    '## Project Overview',
    safe.overview,
    '',
    '## Deliverables',
    safe.deliverables,
    '',
    '## Timeline',
    safe.timeline,
    '',
    '## Constraints',
    safe.constraints,
    '',
    '## Outstanding Decisions',
    safe.outstanding_decisions,
  ]

  if (analysis?.questions?.length) {
    lines.push('', '## Questions for the Client')
    analysis.questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${getItemText(q)}`)
    })
  }

  if (analysis?.checklist?.length) {
    lines.push('', '## Deliverables Checklist')
    analysis.checklist.forEach((item, idx) => {
      const key = getChecklistItemKey(item, idx)
      const done = checkedKeys.includes(key) || checkedKeys.includes(idx)
      lines.push(`- [${done ? 'x' : ' '}] ${getItemText(item)}`)
    })
  }

  return lines.join('\n')
}

/**
 * Parses brief text back into structured fields without losing or corrupting content.
 * Matches canonical section headings anchored to line starts (separated by blank lines
 * or the document header) so inline labels like "Timeline:" inside a paragraph do not split it.
 *
 * Returns `{ fields, ok, hasUnstructuredContent }`.
 */
export function parseBriefTextToFieldsSafe(text) {
  if (!text || typeof text !== 'string') {
    return {
      fields: { ...EMPTY_BRIEF_FIELDS },
      ok: true,
      hasUnstructuredContent: false,
    }
  }

  const normalizedText = text.replace(/\r\n/g, '\n')
  const headerPattern =
    /(?:^|\n\n)(Project overview|Deliverables|Timeline|Constraints|Outstanding decisions):[ \t]*/gi

  const matches = []
  let m
  while ((m = headerPattern.exec(normalizedText)) !== null) {
    const labelStart = m[0].startsWith('\n\n') ? m.index + 2 : m.index
    const matchedLabel = m[1].toLowerCase()
    const def = SECTION_DEFS.find((d) => d.label.toLowerCase() === matchedLabel)
    if (!def) continue
    // Only record the first canonical occurrence of each section heading
    if (matches.some((existing) => existing.key === def.key)) continue
    matches.push({
      key: def.key,
      labelStart,
      contentStart: m.index + m[0].length,
    })
  }

  // If no standard headings exist, keep the user's text intact in overview
  if (matches.length === 0) {
    const stripped = normalizedText.replace(/^PROJECT BRIEF\s*/i, '').trim()
    return {
      fields: { ...EMPTY_BRIEF_FIELDS },
      ok: false,
      hasUnstructuredContent: Boolean(stripped),
    }
  }

  const result = { ...EMPTY_BRIEF_FIELDS }
  let hasUnstructuredContent = false

  // Preserve any custom preamble placed before the first section (ignoring standard "PROJECT BRIEF")
  const preamble = normalizedText
    .slice(0, matches[0].labelStart)
    .replace(/^PROJECT BRIEF\s*/i, '')
    .trim()
  if (preamble) {
    hasUnstructuredContent = true
  }

  for (let i = 0; i < matches.length; i += 1) {
    const current = matches[i]
    const nextStart =
      i + 1 < matches.length ? matches[i + 1].labelStart : normalizedText.length
    const rawValue = normalizedText.slice(current.contentStart, nextStart).trim()
    result[current.key] = isPlaceholderValue(rawValue) ? '' : rawValue
  }

  // If there was a custom preamble, prepend it safely so no text is ever dropped
  if (preamble) {
    result.overview = result.overview
      ? `${preamble}\n\n${result.overview}`
      : preamble
  }

  return {
    fields: result,
    ok: true,
    hasUnstructuredContent,
  }
}

export function parseBriefTextToFields(text) {
  return parseBriefTextToFieldsSafe(text).fields
}

export function getChecklistItemKey(item, index) {
  const text = getItemText(item).trim().toLowerCase()
  return `${index}::${text.slice(0, 80)}`
}

export function computeClarityMetrics(analysis) {
  const confirmed = analysis?.confirmed?.length || 0
  const unclear = analysis?.unclear?.length || 0
  const missing = analysis?.missing?.length || 0
  const total = confirmed + unclear + missing

  if (total === 0) {
    return { confirmed, unclear, missing, total: 0, score: 0 }
  }

  // Weighted clarity score: confirmed counts full, unclear counts 0.35, missing counts 0
  const rawScore = ((confirmed + unclear * 0.35) / total) * 100
  const score = Math.round(rawScore)

  return { confirmed, unclear, missing, total, score }
}

export function getClarityBand(score) {
  if (score >= 70) return { label: 'High clarity', tone: 'confirmed' }
  if (score >= 40) return { label: 'Needs review', tone: 'unclear' }
  return { label: 'Early draft', tone: 'missing' }
}

export function formatRelativeDate(isoOrString) {
  if (!isoOrString) return 'Just now'
  const date = new Date(isoOrString)
  if (Number.isNaN(date.getTime())) return String(isoOrString)

  const diffMs = Date.now() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)

  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 7) return `${diffDay}d ago`

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  })
}

export function formatFullDate(isoOrString) {
  if (!isoOrString) return ''
  const date = new Date(isoOrString)
  if (Number.isNaN(date.getTime())) return String(isoOrString)

  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function deriveTitleFromRequest(request) {
  if (!request) return 'Untitled Project Brief'
  const cleaned = request.trim().replace(/\s+/g, ' ')
  const firstSentence = cleaned.split(/[.!?\n]/)[0]?.trim() || cleaned
  if (firstSentence.length <= 48) return firstSentence
  return `${firstSentence.slice(0, 45).trim()}…`
}

export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function slugifyFilename(title) {
  return (
    (title || 'briefready-project-brief')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'briefready-project-brief'
  )
}
