import { cn } from '@/lib/utils'

export function Wordmark({
  className,
  inverted = false,
}: {
  className?: string
  inverted?: boolean
}) {
  return (
    <span
      className={cn(
        'inline-flex items-baseline font-display leading-none font-semibold tracking-[-0.035em]',
        inverted ? 'text-[#FBF7EE]' : 'text-primary',
        className,
      )}
    >
      Sweety
      <span
        aria-hidden="true"
        className={cn(
          'mb-[0.16em] ml-[0.12em] size-[0.15em] rounded-full',
          inverted ? 'bg-[#E0A04A]' : 'bg-accent',
        )}
      />
    </span>
  )
}

export function KenpathCredit({
  className,
  inverted = false,
}: {
  className?: string
  inverted?: boolean
}) {
  return (
    <a
      href="https://kenpath.io"
      target="_blank"
      rel="noreferrer"
      title="Kenpath"
      className={cn(
        'inline-flex items-center gap-2 text-[12px] font-medium transition-opacity duration-150 hover:opacity-75',
        inverted ? 'text-[#F8F3E7]/75' : 'text-muted-foreground',
        className,
      )}
    >
      <img
        src="/brand/kenpath-logo.png"
        alt="Kenpath"
        className={cn(
          'h-[15px] w-auto shrink-0',
          inverted && 'brightness-0 invert opacity-80',
        )}
      />
    </a>
  )
}

export function AuthTrace() {
  const points = [
    { x: 40, y: 124, label: 'Morning', value: 96, anchor: 'start' },
    { x: 150, y: 97, label: 'Breakfast', value: 137, anchor: 'middle' },
    { x: 262, y: 105, label: 'Lunch', value: 125, anchor: 'middle' },
    { x: 380, y: 85, label: 'Dinner', value: 156, anchor: 'end' },
  ] as const

  return (
    <figure className="w-full max-w-[460px]">
      <div className="flex items-center justify-between text-[10px] font-medium tracking-[0.14em] text-[#F8F3E7]/55 uppercase">
        <span>A sample day</span>
        <span>Target 70–140</span>
      </div>

      <svg
        viewBox="0 0 440 220"
        className="mt-3 w-full overflow-visible"
        role="img"
        aria-label="Illustrative daily glucose trace: 96 in the morning, 137 after breakfast, 125 after lunch and 156 after dinner, with the target range shaded."
      >
        <rect x="40" y="95" width="350" height="45.5" rx="8" fill="#F8F3E7" opacity="0.07" />
        <line
          x1="40"
          y1="140.5"
          x2="390"
          y2="140.5"
          stroke="#F8F3E7"
          strokeOpacity="0.16"
          strokeDasharray="3 5"
        />
        <line
          x1="40"
          y1="95"
          x2="390"
          y2="95"
          stroke="#F8F3E7"
          strokeOpacity="0.16"
          strokeDasharray="3 5"
        />
        <line x1="40" y1="166" x2="390" y2="166" stroke="#F8F3E7" strokeOpacity="0.12" />

        <text x="32" y="99" textAnchor="end" fill="#F8F3E7" opacity="0.42" fontSize="10">
          140
        </text>
        <text x="32" y="144" textAnchor="end" fill="#F8F3E7" opacity="0.42" fontSize="10">
          70
        </text>

        <path
          d="M40 124 C 76 110, 112 100, 150 97 C 196 94, 222 107, 262 105 C 304 103, 340 89, 380 85"
          fill="none"
          stroke="#F8F3E7"
          strokeOpacity="0.82"
          strokeWidth="2"
          strokeLinecap="round"
          pathLength="1"
          className="trace-line"
        />

        {points.map((point) => (
          <g key={point.label}>
            <circle
              cx={point.x}
              cy={point.y}
              r="6"
              fill="#E0A04A"
              stroke="#123E33"
              strokeWidth="3"
              className="trace-dot"
            />
            <text
              x={point.x}
              y={point.y - 15}
              textAnchor={point.anchor}
              fill="#F8F3E7"
              opacity="0.86"
              fontSize="11"
              fontWeight="500"
            >
              {point.value}
            </text>
            <text
              x={point.x}
              y="190"
              textAnchor={point.anchor}
              fill="#F8F3E7"
              opacity="0.45"
              fontSize="10"
            >
              {point.label}
            </text>
          </g>
        ))}
      </svg>

      <figcaption className="mt-1 text-[11px] leading-relaxed text-[#F8F3E7]/40">
        Illustrative readings, not your data.
      </figcaption>
    </figure>
  )
}
