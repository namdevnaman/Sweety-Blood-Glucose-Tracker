import { Coffee, MoonStar, Sunrise, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import type { Slot } from '@/lib/glucose'
import { cn } from '@/lib/utils'

export const SLOT_ICONS: Record<Slot, LucideIcon> = {
  morning: Sunrise,
  after_breakfast: Coffee,
  after_lunch: UtensilsCrossed,
  after_dinner: MoonStar,
}

export function SlotIcon({ slot, className }: { slot: Slot; className?: string }) {
  const Icon = SLOT_ICONS[slot]
  return <Icon className={cn('size-[17px]', className)} strokeWidth={1.7} aria-hidden="true" />
}
