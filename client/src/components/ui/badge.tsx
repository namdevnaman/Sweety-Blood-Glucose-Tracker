import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] leading-none font-semibold tracking-[0.01em] whitespace-nowrap',
  {
    variants: {
      tone: {
        neutral: 'border-border bg-secondary/60 text-secondary-foreground',
        'in-range': 'border-in-range/20 bg-in-range-soft text-in-range',
        low: 'border-low/20 bg-low-soft text-low',
        high: 'border-high/20 bg-high-soft text-high',
        'very-high': 'border-very-high/20 bg-very-high-soft text-very-high',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
)

function Badge({
  className,
  tone,
  children,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-80" />
      {children}
    </span>
  )
}

export { Badge, badgeVariants }
