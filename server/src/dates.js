export const SLOTS = [
  { id: 'morning', label: 'Morning (fasting)' },
  { id: 'after_breakfast', label: 'After breakfast' },
  { id: 'after_lunch', label: 'After lunch' },
  { id: 'after_dinner', label: 'After dinner' },
]

export const SLOT_IDS = SLOTS.map((slot) => slot.id)
export const SLOT_LABELS = Object.fromEntries(SLOTS.map((slot) => [slot.id, slot.label]))

// Spelled out rather than taken from Intl: newer ICU data abbreviates September
// as "Sept", while the assignment (and the reports UI) use "Sep".
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Today's calendar date in the configured clinic timezone, as YYYY-MM-DD. */
export function today(timezone) {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: timezone,
  }).format(new Date())
}

export function isYmd(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function addDays(ymd, days) {
  const date = new Date(`${ymd}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function startOfMonth(ymd) {
  return `${ymd.slice(0, 7)}-01`
}

export function endOfMonth(ymd) {
  const [year, month] = ymd.split('-').map(Number)
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10)
}

export function formatLongDate(ymd) {
  const [year, month, day] = ymd.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

/** "15 Oct 2026" or "1 Oct – 15 Oct 2026". */
export function formatRange(from, to) {
  if (from === to) return formatLongDate(from)

  const [fromYear, fromMonth, fromDay] = from.split('-').map(Number)
  const [toYear, toMonth, toDay] = to.split('-').map(Number)
  const fromLabel = `${fromDay} ${MONTHS[fromMonth - 1]}`
  const toLabel = `${toDay} ${MONTHS[toMonth - 1]}`

  if (fromYear === toYear) return `${fromLabel} – ${toLabel} ${toYear}`
  return `${fromLabel} ${fromYear} – ${toLabel} ${toYear}`
}

export function buildReportRange(type, date) {
  if (type === 'daily') {
    return { from: date, to: date, label: formatLongDate(date) }
  }

  if (type === 'month-to-date') {
    const from = startOfMonth(date)
    return { from, to: date, label: formatRange(from, date) }
  }

  if (type === 'monthly') {
    const previousMonthEnd = addDays(startOfMonth(date), -1)
    const from = startOfMonth(previousMonthEnd)
    return { from, to: previousMonthEnd, label: formatRange(from, previousMonthEnd) }
  }

  return null
}
