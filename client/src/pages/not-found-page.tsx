import { ArrowLeft, FileQuestion } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[55vh] flex-col items-start justify-center">
      <div className="flex size-11 items-center justify-center rounded-full border border-border bg-secondary/40">
        <FileQuestion className="size-5 text-muted-foreground" strokeWidth={1.6} />
      </div>
      <h1 className="mt-4 text-[28px] leading-tight font-semibold tracking-[-0.03em] sm:text-[32px]">
        This page isn&apos;t here.
      </h1>
      <p className="mt-2 max-w-[42ch] text-sm leading-relaxed text-muted-foreground">
        The link may be out of date. Your readings are still in the journal.
      </p>
      <Button asChild variant="outline" className="mt-6">
        <Link to="/">
          <ArrowLeft data-icon="inline-start" strokeWidth={1.8} />
          Back to readings
        </Link>
      </Button>
    </div>
  )
}
