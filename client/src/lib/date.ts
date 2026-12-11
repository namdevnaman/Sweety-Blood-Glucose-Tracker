import { addDays, format, isValid, parseISO } from 'date-fns'

export function todayYmd() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`
}

export function isValidYmd(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = parseISO(value)
  return isValid(date) && format(date, 'yyyy-MM-dd') === value
}

export function shiftDate(ymd: string, days: number) {
  return format(addDays(parseISO(ymd), days), 'yyyy-MM-dd')
}

export function formatPageDate(ymd: string) {
  return format(parseISO(ymd), 'EEEE, d MMMM yyyy')
}

export function formatShortDate(ymd: string) {
  return format(parseISO(ymd), 'd MMM yyyy')
}

export function formatDayMonth(ymd: string) {
  return format(parseISO(ymd), 'd MMM')
}
