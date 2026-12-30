export const BRIEF_STATUSES = [
  { id: 'draft', label: 'Draft', tone: 'neutral' },
  { id: 'in_review', label: 'In Review', tone: 'unclear' },
  { id: 'approved', label: 'Approved', tone: 'confirmed' },
  { id: 'completed', label: 'Completed', tone: 'accent' },
]

export const BRIEF_STATUS_MAP = BRIEF_STATUSES.reduce((acc, item) => {
  acc[item.id] = item
  return acc
}, {})

export function getBriefStatus(valueOrBrief) {
  const raw =
    typeof valueOrBrief === 'string'
      ? valueOrBrief
      : valueOrBrief?.status
  return BRIEF_STATUS_MAP[raw] ? raw : 'draft'
}

export function getBriefStatusMeta(valueOrBrief) {
  const id = getBriefStatus(valueOrBrief)
  return BRIEF_STATUS_MAP[id]
}
