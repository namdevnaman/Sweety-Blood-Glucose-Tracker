import { useEffect, useState } from 'react'
import { CalendarDays, NotebookPen, Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatedNumber } from '@/components/animated-number'
import { GlucoseChart } from '@/components/glucose-chart'
import { SlotIcon } from '@/components/slot-icon'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/feedback'
import { Input, Label } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { api } from '@/lib/api'
import { formatShortDate, isValidYmd, todayYmd } from '@/lib/date'
import { getGlucoseStatus, SLOT_BY_ID } from '@/lib/glucose'
import type { Report, ReportType } from '@/lib/types'

const REPORT_TYPES: ReportType[] = ['daily', 'month-to-date', 'monthly']

const TYPE_HELP: Record<ReportType, string> = {
  daily: 'The selected date.',
  'month-to-date': 'From the 1st of the month to the selected date.',
  monthly: 'The full calendar month before the selected date.',
}

function ReportSkeleton() {
  return (
    <div className="mt-8 flex flex-col gap-6">
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="border-b border-border px-5 py-4">
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="bg-card px-5 py-4">
              <Skeleton className="h-2.5 w-14" />
              <Skeleton className="mt-3 h-7 w-20" />
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="mt-5 h-[260px] w-full" />
      </div>
    </div>
  )
}

export function ReportsPage() {
  const today = todayYmd()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawType = searchParams.get('type')
  const type: ReportType = REPORT_TYPES.includes(rawType as ReportType)
    ? (rawType as ReportType)
    : 'daily'

  const rawDate = searchParams.get('date') ?? ''
  const date = rawDate && isValidYmd(rawDate) && rawDate <= today ? rawDate : today

  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshIndex, setRefreshIndex] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setReport(null)

    api
      .getReport(type, date)
      .then((response) => {
        if (active) setReport(response.report)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'We could not load this report. Please try again.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [type, date, refreshIndex])

  function updateQuery(nextType: ReportType, nextDate: string) {
    setSearchParams({ type: nextType, date: nextDate })
  }

  const hasReadings = report && report.stats.count > 0
  const isEmpty = report && report.stats.count === 0

  return (
    <div>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em] sm:text-[31px]">
              Reports
            </h1>
            <p className="mt-1.5 max-w-[52ch] text-[13px] leading-relaxed text-muted-foreground">
              The highest, lowest and average of your readings, for a day, the month so far, or
              last month.
            </p>
          </div>
          <Button variant="outline" size="sm" asChild className="w-full sm:w-auto">
            <Link to={`/?date=${date}`}>
              <CalendarDays data-icon="inline-start" strokeWidth={1.8} />
              Open journal
            </Link>
          </Button>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Tabs
              value={type}
              onValueChange={(next) => updateQuery(next as ReportType, date)}
            >
              <TabsList className="w-full sm:w-auto">
                <TabsTrigger value="daily" className="flex-1 sm:flex-none">
                  Daily
                </TabsTrigger>
                <TabsTrigger value="month-to-date" className="flex-1 sm:flex-none">
                  Month to date
                </TabsTrigger>
                <TabsTrigger value="monthly" className="flex-1 sm:flex-none">
                  Last month
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex items-center gap-2">
              <Label htmlFor="report-date" className="text-[12px] font-normal text-muted-foreground">
                Date
              </Label>
              <Input
                id="report-date"
                type="date"
                value={date}
                max={today}
                onChange={(event) => {
                  if (event.target.value) updateQuery(type, event.target.value)
                }}
                className="h-10 w-[152px]"
              />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">{TYPE_HELP[type]}</p>
        </div>
      </div>

      {error ? (
        <Alert variant="error" className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRefreshIndex((index) => index + 1)}
            >
              Try again
            </Button>
          </div>
        </Alert>
      ) : null}

      {loading ? <ReportSkeleton /> : null}

      {isEmpty ? (
        <section className="mt-8 rounded-xl border border-border bg-card px-6 py-14 text-center shadow-card">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-border bg-secondary/40">
            <NotebookPen className="size-5 text-muted-foreground" strokeWidth={1.6} />
          </div>
          <p className="mt-5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            {report.label}
          </p>
          <h2 className="mt-2 text-[18px] font-semibold tracking-[-0.02em]">
            No readings in this period
          </h2>
          <p className="mx-auto mt-2 max-w-[44ch] text-[13px] leading-relaxed text-muted-foreground">
            When you record readings, the highest, lowest and average will appear here.
          </p>
          <Button variant="outline" size="sm" asChild className="mt-5">
            <Link to={`/?date=${date}`}>
              <Plus data-icon="inline-start" strokeWidth={1.8} />
              Add a reading
            </Link>
          </Button>
        </section>
      ) : null}

      {hasReadings && report ? (
        <div className="mt-8 flex flex-col gap-6">
          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-5 py-4">
              <h2 className="text-sm font-semibold">Summary</h2>
              <span className="text-[12px] text-muted-foreground">{report.label}</span>
            </header>
            <dl
              aria-live="polite"
              className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4"
            >
              <div className="bg-card px-5 py-4">
                <dt className="text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Highest
                </dt>
                <dd className="mt-1.5 tabular text-[29px] leading-none font-semibold tracking-[-0.03em]">
                  {report.stats.highest !== null ? (
                    <>
                      <AnimatedNumber value={report.stats.highest} />
                      <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                        mg/dl
                      </span>
                    </>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="bg-card px-5 py-4">
                <dt className="text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Lowest
                </dt>
                <dd className="mt-1.5 tabular text-[29px] leading-none font-semibold tracking-[-0.03em]">
                  {report.stats.lowest !== null ? (
                    <>
                      <AnimatedNumber value={report.stats.lowest} />
                      <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                        mg/dl
                      </span>
                    </>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="bg-card px-5 py-4">
                <dt className="text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Average
                </dt>
                <dd className="mt-1.5 tabular text-[29px] leading-none font-semibold tracking-[-0.03em]">
                  {report.stats.average !== null ? (
                    <>
                      <AnimatedNumber value={report.stats.average} decimals={1} />
                      <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                        mg/dl
                      </span>
                    </>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="bg-card px-5 py-4">
                <dt className="text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Readings
                </dt>
                <dd className="mt-1.5 tabular text-[29px] leading-none font-semibold tracking-[-0.03em]">
                  <AnimatedNumber value={report.stats.count} />
                  <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                    in period
                  </span>
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-border bg-card p-4 shadow-card sm:p-5">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold">Readings over time</h2>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  Each point is one reading. Shaded band is the general target range.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-4 rounded-[3px] bg-in-range/20" aria-hidden="true" />
                  Target
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded-full bg-primary" aria-hidden="true" />
                  Reading
                </span>
              </div>
            </header>
            <div className="mt-5">
              <GlucoseChart readings={report.readings} daily={type === 'daily'} />
            </div>
          </section>

          {type === 'daily' ? (
            <section className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
              <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
                <h2 className="text-sm font-semibold">
                  Readings on {formatShortDate(report.date)}
                </h2>
                <Badge tone="neutral">{report.stats.count} logged</Badge>
              </header>
              <ul className="divide-y divide-border">
                {report.readings.map((reading) => {
                  const status = getGlucoseStatus(reading.value)
                  return (
                    <li key={reading.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/35 text-muted-foreground">
                        <SlotIcon slot={reading.slot} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium">
                          {SLOT_BY_ID[reading.slot].label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {formatShortDate(reading.date)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="tabular text-[20px] font-semibold tracking-[-0.02em]">
                          {reading.value}
                          <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                            mg/dl
                          </span>
                        </p>
                        <Badge tone={status.tone} className="mt-1">
                          {status.label}
                        </Badge>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
