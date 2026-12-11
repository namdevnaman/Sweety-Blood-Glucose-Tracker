import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

function Spinner({ className }: { className?: string }) {
  return (
    <Loader2 aria-hidden="true" className={cn('size-4 animate-spin', className)} strokeWidth={2} />
  )
}

function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-lg bg-secondary', className)} />
}

export { Skeleton, Spinner }
