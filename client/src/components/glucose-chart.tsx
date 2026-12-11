import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useReducedMotion } from 'motion/react'
import { formatDayMonth, formatShortDate } from '@/lib/date'
import { SLOT_BY_ID, TARGET_RANGE, type Slot } from '@/lib/glucose'
import type { Reading } from '@/lib/types'

type ChartPoint = {
  index: number
  date: string
  slot: Slot
  value: number
}

const SLOT_TICKS: Record<Slot, string> = {
  morning: 'Morning',
  after_breakfast: 'Breakfast',
  after_lunch: 'Lunch',
  after_dinner: 'Dinner',
}

export function GlucoseChart({ readings, daily = false }: { readings: Reading[]; daily?: boolean }) {
  const shouldReduceMotion = useReducedMotion()

  const data: ChartPoint[] = readings.map((reading, index) => ({
    index,
    date: reading.date,
    slot: reading.slot,
    value: reading.value,
  }))

  const highestReading = Math.max(140, ...readings.map((reading) => reading.value))
  const yMax = Math.max(200, Math.ceil((highestReading + 20) / 40) * 40)

  const dayStarts = data
    .filter((point, index) => index === 0 || point.date !== data[index - 1].date)
    .map((point) => point.index)
  const tickStep = Math.max(1, Math.ceil(dayStarts.length / 7))
  const ticks = daily ? data.map((point) => point.index) : dayStarts.filter((_, index) => index % tickStep === 0)

  return (
    <figure>
      <div className="h-[260px] w-full sm:h-[300px]" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid
              horizontal
              vertical={false}
              stroke="var(--border)"
              strokeDasharray="3 5"
            />
            <ReferenceArea
              y1={TARGET_RANGE.min}
              y2={TARGET_RANGE.max}
              fill="var(--in-range)"
              fillOpacity={0.08}
              stroke="none"
            />
            <XAxis
              dataKey="index"
              type="number"
              domain={[0, Math.max(1, data.length - 1)]}
              ticks={ticks}
              tickFormatter={(value: number) => {
                const point = data[value]
                if (!point) return ''
                return daily ? SLOT_TICKS[point.slot] : formatDayMonth(point.date)
              }}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              minTickGap={16}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
            />
            <YAxis
              domain={[40, yMax]}
              width={38}
              tickLine={false}
              axisLine={false}
              tickMargin={6}
              allowDecimals={false}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
            />
            <Tooltip
              cursor={{ stroke: 'var(--border-strong)', strokeDasharray: '4 4' }}
              contentStyle={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: '10px',
                boxShadow: 'var(--shadow-card)',
                padding: '10px 12px',
                fontSize: '12px',
              }}
              labelStyle={{ color: 'var(--muted-foreground)', fontSize: '11px' }}
              itemStyle={{ color: 'var(--foreground)', fontWeight: 600 }}
              labelFormatter={(value) => {
                const point = data[Number(value)]
                return point ? `${formatShortDate(point.date)} · ${SLOT_BY_ID[point.slot].label}` : ''
              }}
              formatter={(value) => [`${value} mg/dl`, 'Reading']}
            />
            <Line
              type="linear"
              dataKey="value"
              stroke="var(--primary)"
              strokeWidth={2}
              dot={
                data.length <= 12
                  ? { r: 3, strokeWidth: 2, fill: 'var(--card)', stroke: 'var(--primary)' }
                  : false
              }
              activeDot={{ r: 4, strokeWidth: 2, fill: 'var(--accent)', stroke: 'var(--card)' }}
              isAnimationActive={!shouldReduceMotion}
              animationDuration={400}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="sr-only">
        <table>
          <caption>Readings shown in the chart</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Time slot</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {readings.map((reading) => (
              <tr key={reading.id}>
                <td>{formatShortDate(reading.date)}</td>
                <td>{SLOT_BY_ID[reading.slot].label}</td>
                <td>{reading.value} mg/dl</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
