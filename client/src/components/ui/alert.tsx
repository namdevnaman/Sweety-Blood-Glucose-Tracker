import type { ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

type AlertVariant = 'info' | 'success' | 'error'

const styles: Record<AlertVariant, { container: string; icon: typeof Info }> = {
  info: {
    container: 'border-border bg-secondary/45',
    icon: Info,
  },
  success: {
    container: 'border-in-range/20 bg-in-range-soft/70',
    icon: CircleCheck,
  },
  error: {
    container: 'border-destructive/25 bg-destructive/[0.055]',
    icon: CircleAlert,
  },
}

function Alert({
  variant = 'info',
  children,
  className,
}: {
  variant?: AlertVariant
  children: ReactNode
  className?: string
}) {
  const { container, icon: Icon } = styles[variant]

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed text-foreground',
        container,
        className,
      )}
    >
      <Icon
        className={cn(
          'mt-0.5 size-4 shrink-0',
          variant === 'error'
            ? 'text-destructive'
            : variant === 'success'
              ? 'text-in-range'
              : 'text-muted-foreground',
        )}
        strokeWidth={1.9}
        aria-hidden="true"
      />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export { Alert }
