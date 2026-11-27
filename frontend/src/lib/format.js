const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

export const formatCount = (n = 0) => compact.format(n || 0)

export const plural = (n, word) => `${formatCount(n)} ${word}${n === 1 ? '' : 's'}`

export const formatDuration = (seconds = 0) => {
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

const UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
]
const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export const timeAgo = (date) => {
  if (!date) return ''
  const diff = (new Date(date).getTime() - Date.now()) / 1000
  for (const [unit, secs] of UNITS) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit)
  }
  return 'just now'
}

// Dashboard returns createdAt as {year, month, day} ($dateToParts).
export const partsToDate = (p) =>
  p && typeof p === 'object' && 'year' in p ? new Date(p.year, p.month - 1, p.day) : new Date(p)

export const formatDate = (d) =>
  partsToDate(d).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })

export const titleCase = (s = '') => s.replace(/\b\w/g, (c) => c.toUpperCase())

export const assetUrl = (a) => (typeof a === 'string' ? a : a?.url) || ''
