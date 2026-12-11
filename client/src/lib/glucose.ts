export const SLOTS = [
  { id: 'morning', label: 'Morning (fasting)', short: 'Morning' },
  { id: 'after_breakfast', label: 'After breakfast', short: 'After breakfast' },
  { id: 'after_lunch', label: 'After lunch', short: 'After lunch' },
  { id: 'after_dinner', label: 'After dinner', short: 'After dinner' },
] as const

export type Slot = (typeof SLOTS)[number]['id']

export const SLOT_BY_ID = Object.fromEntries(SLOTS.map((slot) => [slot.id, slot])) as Record<
  Slot,
  (typeof SLOTS)[number]
>

export type StatusTone = 'low' | 'in-range' | 'high' | 'very-high'

export function getGlucoseStatus(value: number): { label: string; tone: StatusTone } {
  if (value < 70) return { label: 'Low', tone: 'low' }
  if (value <= 140) return { label: 'In range', tone: 'in-range' }
  if (value <= 180) return { label: 'High', tone: 'high' }
  return { label: 'Very high', tone: 'very-high' }
}

export const TARGET_RANGE = { min: 70, max: 140 }
