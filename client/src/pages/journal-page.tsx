import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AnimatedNumber } from '@/components/animated-number'
import { ReadingFormDialog } from '@/components/reading-form-dialog'
import { SlotIcon } from '@/components/slot-icon'
import { Alert } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton, Spinner } from '@/components/ui/feedback'
import { api } from '@/lib/api'
import {
  formatPageDate,
  formatShortDate,
  isValidYmd,
  shiftDate,
  todayYmd,
} from '@/lib/date'
import {
  getGlucoseStatus,
  SLOTS,
  SLOT_BY_ID,
  TARGET_RANGE,
  type Slot,
  type StatusTone,
} from '@/lib/glucose'
import type { Reading, Report } from '@/lib/types'
import { cn } from '@/lib/utils'

const STATUS_TEXT: Record<StatusTone, string> = {
  low: 'text-low',
  'in-range': 'text-in-range',
  high: 'text-high',
  'very-high': 'text-very-high',
}

const STATUS_DOT: Record<StatusTone, string> = {
  low: 'bg-low',
  'in-range': 'bg-in-range',
  high: 'bg-high',
  'very-high': 'bg-very-high',
}

type DayData = {
  date: string
  readings: Reading[]
  report: Report
}

function ReadingRow({
  slot,
  reading,
  onAdd,
  onEdit,
  onDelete,
}: {
  slot: Slot
  reading?: Reading
  onAdd: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const status = reading ? getGlucoseStatus(reading.value) : null

  return (
    <li className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/35 text-muted-foreground">
        <SlotIcon slot={slot} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-foreground sm:text-sm">
          {SLOT_BY_ID[slot].label}
        </p>
        {reading && status ? (
          <span
            className={cn(
              'mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium',
              STATUS_TEXT[status.tone],
            )}
          >
            <span aria-hidden="true" className={cn('size-1.5 rounded-full', STATUS_DOT[status.tone])} />
            {status.label}
          </span>
        ) : (
          <p className="mt-0.5 text-[11px] text-muted-foreground">Not logged</p>
        )}
      </div>

      {reading ? (
        <>
          <div className="text-right whitespace-nowrap">
            <span className="tabular text-[22px] font-semibold tracking-[-0.03em] sm:text-[24px]">
              {reading.value}
            </span>
            <span className="ml-1 hidden text-[11px] text-muted-foreground sm:inline">mg/dl</span>
          </div>
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onEdit}
              aria-label={`Edit ${SLOT_BY_ID[slot].label} reading`}
              title="Edit reading"
            >
              <Pencil strokeWidth={1.8} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onDelete}
              aria-label={`Delete ${SLOT_BY_ID[slot].label} reading`}
              title="Delete reading"
            >
              <Trash2 strokeWidth={1.8} />
            </Button>
          </div>
        </>
      ) : (
        <Button variant="ghost" size="sm" onClick={onAdd} aria-label={`Add ${SLOT_BY_ID[slot].label} reading`}>
          <Plus data-icon="inline-start" strokeWidth={1.8} />
          Add
        </Button>
      )}
    </li>
  )
}

function RangeStrip({ readings }: { readings: Reading[] }) {
  const position = (value: number) => {
    const clamped = Math.min(240, Math.max(40, value))
    return ((clamped - 40) / 200) * 100
  }

  const bandLeft = position(TARGET_RANGE.min)
  const bandWidth = position(TARGET_RANGE.max) - bandLeft

  return (
    <div>
      <div aria-hidden="true" className="relative h-2 rounded-full bg-secondary">
        <div
          className="absolute inset-y-0 rounded-full bg-in-range/20"
          style={{ left: `${bandLeft}%`, width: `${bandWidth}%` }}
        />
        {readings.map((reading) => {
          const status = getGlucoseStatus(reading.value)
          return (
            <span
              key={reading.id}
              title={`${SLOT_BY_ID[reading.slot].label}: ${reading.value} mg/dl`}
              className={cn(
                'absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card',
                STATUS_DOT[status.tone],
              )}
              style={{ left: `${position(reading.value)}%` }}
            />
          )
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
        <span>40</span>
        <span>Target 70–140</span>
        <span>240+</span>
      </div>
      <p className="sr-only">
        {readings
          .map(
            (reading) =>
              `${SLOT_BY_ID[reading.slot].label}: ${reading.value} mg/dl, ${getGlucoseStatus(reading.value).label}`,
          )
          .join('. ')}
      </p>
    </div>
  )
}

function DailySummary({
  report,
  date,
  onAdd,
}: {
  report: Report
  date: string
  onAdd: () => void
}) {
  const hasReadings = report.stats.count > 0

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <div>
          <h2 className="text-sm font-semibold">Daily report</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{formatShortDate(date)}</p>
        </div>
        <span className="tabular rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
          {report.stats.count} of 4
        </span>
      </header>

      {hasReadings ? (
        <>
          <dl
            aria-live="polite"
            className="grid grid-cols-2 gap-px border-b border-border bg-border"
          >
            <div className="bg-card px-4 py-4">
              <dt className="text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Highest
              </dt>
              <dd className="mt-1.5 tabular text-[27px] leading-none font-semibold tracking-[-0.03em]">
                {report.stats.highest !== null ? (
                  <>
                    <AnimatedNumber value={report.stats.highest} />
                    <span className="ml-1 text-[10px] font-normal text-muted-foreground">mg/dl</span>
                  </>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div className="bg-card px-4 py-4">
              <dt className="text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Lowest
              </dt>
              <dd className="mt-1.5 tabular text-[27px] leading-none font-semibold tracking-[-0.03em]">
                {report.stats.lowest !== null ? (
                  <>
                    <AnimatedNumber value={report.stats.lowest} />
                    <span className="ml-1 text-[10px] font-normal text-muted-foreground">mg/dl</span>
                  </>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div className="bg-card px-4 py-4">
              <dt className="text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Average
              </dt>
              <dd className="mt-1.5 tabular text-[27px] leading-none font-semibold tracking-[-0.03em]">
                {report.stats.average !== null ? (
                  <>
                    <AnimatedNumber value={report.stats.average} decimals={1} />
                    <span className="ml-1 text-[10px] font-normal text-muted-foreground">mg/dl</span>
                  </>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div className="bg-card px-4 py-4">
              <dt className="text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Readings
              </dt>
              <dd className="mt-1.5 tabular text-[27px] leading-none font-semibold tracking-[-0.03em]">
                <AnimatedNumber value={report.stats.count} />
                <span className="ml-1 text-[10px] font-normal text-muted-foreground">of 4</span>
              </dd>
            </div>
          </dl>

          <div className="px-4 py-4 sm:px-5">
            <RangeStrip readings={report.readings} />
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
            <span className="text-[10px] leading-tight text-muted-foreground">
              General reference, not medical advice.
            </span>
            <Link
              to={`/reports?type=daily&date=${date}`}
              className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-primary hover:underline"
            >
              Daily report
              <ArrowUpRight className="size-3.5" strokeWidth={1.8} />
            </Link>
          </div>
        </>
      ) : (
        <div className="px-5 py-8 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-full border border-border bg-secondary/40">
            <CalendarDays className="size-5 text-muted-foreground" strokeWidth={1.6} />
          </div>
          <h3 className="mt-4 text-sm font-semibold">No readings yet</h3>
          <p className="mx-auto mt-1.5 max-w-[28ch] text-[12px] leading-relaxed text-muted-foreground">
            Add your first reading for this day and the summary will appear here.
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={onAdd}>
            <Plus data-icon="inline-start" strokeWidth={1.8} />
            Add reading
          </Button>
        </div>
      )}
    </section>
  )
}

function JournalSkeleton() {
  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_348px]">
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-16" />
        </div>
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="flex items-center gap-3 px-4 py-4 sm:px-5">
            <Skeleton className="size-9 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="mt-2 h-2.5 w-16" />
            </div>
            <Skeleton className="h-6 w-14" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <Skeleton className="h-4 w-28" />
        <div className="mt-5 grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((item) => (
            <div key={item}>
              <Skeleton className="h-2.5 w-12" />
              <Skeleton className="mt-2 h-7 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function JournalPage() {
  const today = todayYmd()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawDate = searchParams.get('date') ?? ''
  const selectedDate =
    rawDate && isValidYmd(rawDate) && rawDate <= today ? rawDate : today

  const [data, setData] = useState<DayData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshIndex, setRefreshIndex] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Reading | null>(null)
  const [preferredSlot, setPreferredSlot] = useState<Slot | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Reading | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    Promise.all([api.getReadings({ date: selectedDate }), api.getReport('daily', selectedDate)])
      .then(([readingsResponse, reportResponse]) => {
        if (!active) return
        setData({
          date: selectedDate,
          readings: readingsResponse.readings,
          report: reportResponse.report,
        })
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'We could not load this day. Please try again.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [selectedDate, refreshIndex])

  const reload = () => setRefreshIndex((index) => index + 1)
  const dataForDay = data?.date === selectedDate ? data : null
  const isLoading = loading || (!dataForDay && !error)
  const readings = dataForDay?.readings ?? []
  const report = dataForDay?.report ?? null
  const readingBySlot = new Map(readings.map((reading) => [reading.slot, reading]))
  const allSlotsFull = readings.length >= 4

  function goToDate(date: string) {
    setSearchParams({ date }, { replace: true })
    setFormOpen(false)
    setEditing(null)
  }

  function openAdd(slot?: Slot) {
    setEditing(null)
    setPreferredSlot(slot ?? null)
    setFormOpen(true)
  }

  function openEdit(reading: Reading) {
    setEditing(reading)
    setPreferredSlot(null)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.deleteReading(deleteTarget.id)
      toast.success('Reading deleted.')
      setDeleteTarget(null)
      reload()
    } catch (deleteError) {
      toast.error(
        deleteError instanceof Error ? deleteError.message : 'Could not delete the reading.',
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em] sm:text-[31px]">
            {formatPageDate(selectedDate)}
          </h1>
          <p className="text-[13px] text-muted-foreground">
            {isLoading
              ? 'Loading your day...'
              : report
                ? `${report.stats.count} of 4 readings logged.`
                : 'Your readings for the day.'}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-10 items-center rounded-xl border border-border bg-card p-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => goToDate(shiftDate(selectedDate, -1))}
                aria-label="Previous day"
                title="Previous day"
              >
                <ChevronLeft strokeWidth={1.8} />
              </Button>
              <input
                type="date"
                value={selectedDate}
                max={today}
                onChange={(event) => {
                  if (event.target.value) goToDate(event.target.value)
                }}
                aria-label="Selected date"
                className="h-8 w-[136px] rounded-md bg-transparent px-1.5 text-[13px] font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/25 sm:w-[148px]"
              />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => goToDate(shiftDate(selectedDate, 1))}
                disabled={selectedDate >= today}
                aria-label="Next day"
                title="Next day"
              >
                <ChevronRight strokeWidth={1.8} />
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToDate(today)}
              disabled={selectedDate === today}
            >
              Today
            </Button>
          </div>

          <Button
            onClick={() => openAdd()}
            disabled={isLoading || allSlotsFull}
            title={allSlotsFull ? 'You can add only 4 readings per day.' : undefined}
            className="w-full sm:w-auto"
          >
            <Plus data-icon="inline-start" strokeWidth={1.8} />
            Add reading
          </Button>
        </div>
      </div>

      {error ? (
        <Alert variant="error" className="mt-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={reload}>
              Try again
            </Button>
          </div>
        </Alert>
      ) : null}

      {isLoading && !dataForDay ? (
        <JournalSkeleton />
      ) : dataForDay && report ? (
        <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_348px]">
          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
              <div>
                <h2 className="text-sm font-semibold">Readings</h2>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  One per time slot, four per day.
                </p>
              </div>
              <span className="tabular text-[12px] text-muted-foreground">
                {readings.length} / 4 logged
              </span>
            </header>

            <ul className="divide-y divide-border">
              {SLOTS.map((slot) => {
                const reading = readingBySlot.get(slot.id)
                return (
                  <ReadingRow
                    key={slot.id}
                    slot={slot.id}
                    reading={reading}
                    onAdd={() => openAdd(slot.id)}
                    onEdit={() => reading && openEdit(reading)}
                    onDelete={() => reading && setDeleteTarget(reading)}
                  />
                )
              })}
            </ul>

            {allSlotsFull ? (
              <div className="flex items-center gap-2 border-t border-border bg-secondary/25 px-4 py-3 text-[11px] text-muted-foreground sm:px-5">
                <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                All four slots are logged. Remove a reading to add another.
              </div>
            ) : null}
          </section>

          <DailySummary report={report} date={selectedDate} onAdd={() => openAdd()} />
        </div>
      ) : !error ? (
        <div className="mt-8 rounded-xl border border-border bg-card p-10 text-center shadow-card">
          <p className="text-sm text-muted-foreground">No data for this day.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : null}

      <div className="sr-only" aria-live="polite">
        {readings.length} of 4 readings logged for {formatShortDate(selectedDate)}.
      </div>

      <ReadingFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        date={selectedDate}
        reading={editing}
        readings={readings}
        initialSlot={preferredSlot}
        onSaved={(savedDate) => {
          if (savedDate !== selectedDate) goToDate(savedDate)
          else reload()
        }}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this reading?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `The ${SLOT_BY_ID[deleteTarget.slot].label} reading of ${deleteTarget.value} mg/dl on ${formatShortDate(deleteTarget.date)} will be removed. This cannot be undone.`
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              className={cn(buttonVariants({ variant: 'outline' }))}
              disabled={deleting}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className={cn(buttonVariants({ variant: 'destructive' }))}
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault()
                void confirmDelete()
              }}
            >
              {deleting ? <Spinner /> : null}
              {deleting ? 'Deleting...' : 'Delete reading'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
