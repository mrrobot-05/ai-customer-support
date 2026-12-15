import { useId } from "react"

import type { CategorySlice, DayBucket } from "@/lib/metrics"
import { cn } from "@/lib/utils"

export function Sparkline({
  values,
  className,
}: {
  values: number[]
  className?: string
}) {
  const rawId = useId()
  const gradientId = `spark-${rawId.replace(/[^a-zA-Z0-9]/g, "")}`
  const data = values.length > 0 ? values : [0]
  const max = Math.max(...data, 1)
  const step = data.length > 1 ? 100 / (data.length - 1) : 100

  const points = data.map((value, index) => {
    const x = index * step
    const y = 33 - (value / max) * 28
    return `${x.toFixed(2)},${y.toFixed(2)}`
  })

  const line = points.join(" ")
  const area = `M0,36 L${points.join(" L")} L100,36 Z`

  return (
    <svg
      viewBox="0 0 100 36"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("h-9 w-full overflow-visible", className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <polyline
        points={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export function ActivityChart({ data }: { data: DayBucket[] }) {
  const max = Math.max(1, ...data.flatMap((day) => [day.tickets, day.events]))

  return (
    <div className="flex h-full flex-col gap-5">
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: "var(--chart-1)" }}
          />
          Pipeline runs
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: "var(--chart-2)" }}
          />
          Ticket activity
        </span>
        <span className="ml-auto hidden text-[11px] sm:inline">
          Last 7 days · hover a bar for detail
        </span>
      </div>

      <div className="relative min-h-44 flex-1">
        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between">
          {[0, 1, 2, 3].map((line) => (
            <div key={line} className="h-px w-full bg-border/70" />
          ))}
        </div>

        <div className="relative flex h-full items-end gap-2 sm:gap-4">
          {data.map((day) => {
            const ticketHeight = (day.tickets / max) * 100
            const eventHeight = (day.events / max) * 100
            return (
              <div
                key={day.key}
                className="group flex h-full min-w-0 flex-1 flex-col justify-end gap-2"
              >
                <div className="flex flex-1 items-end justify-center gap-1">
                  <div
                    title={`${day.events} pipeline runs`}
                    className="w-2.5 rounded-full transition-all duration-300 group-hover:brightness-110 sm:w-3.5"
                    style={{
                      height: `${Math.max(day.events === 0 ? 0 : 4, eventHeight)}%`,
                      backgroundColor: "var(--chart-1)",
                      opacity: day.events === 0 ? 0.12 : 0.9,
                    }}
                  />
                  <div
                    title={`${day.tickets} ticket updates`}
                    className="w-2.5 rounded-full transition-all duration-300 group-hover:brightness-110 sm:w-3.5"
                    style={{
                      height: `${Math.max(day.tickets === 0 ? 0 : 4, ticketHeight)}%`,
                      backgroundColor: "var(--chart-2)",
                      opacity: day.tickets === 0 ? 0.12 : 0.75,
                    }}
                  />
                </div>
                <span className="text-center text-[10px] font-medium text-muted-foreground">
                  {day.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export type DonutSegment = {
  label: string
  value: number
  color: string
}

export function DonutChart({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: DonutSegment[]
  centerValue: string | number
  centerLabel: string
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const gap = segments.filter((segment) => segment.value > 0).length > 1 ? 3 : 0

  const arcs = segments.map((segment, index) => {
    const fraction = total === 0 ? 0 : segment.value / total
    const offset = segments
      .slice(0, index)
      .reduce(
        (sum, previous) =>
          sum + (total === 0 ? 0 : previous.value / total) * circumference,
        0
      )

    return {
      ...segment,
      dash: Math.max(fraction * circumference - gap, 0),
      offset,
    }
  })

  return (
    <div className="relative mx-auto size-40">
      <svg viewBox="0 0 128 128" className="size-full -rotate-90">
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="var(--muted)"
          strokeWidth="13"
        />
        {total === 0 ? null : (
          <g>
            {arcs.map((arc) =>
              arc.dash === 0 ? null : (
                <circle
                  key={arc.label}
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth="13"
                  strokeLinecap="butt"
                  strokeDasharray={`${arc.dash} ${circumference - arc.dash}`}
                  strokeDashoffset={-arc.offset}
                />
              )
            )}
          </g>
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold tracking-tight tabular-nums">
          {centerValue}
        </span>
        <span className="text-[11px] font-medium text-muted-foreground">
          {centerLabel}
        </span>
      </div>
    </div>
  )
}

const BAR_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
]

export function CategoryBars({ categories }: { categories: CategorySlice[] }) {
  if (categories.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No categorised tickets yet.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {categories.slice(0, 5).map((category, index) => (
        <div key={category.key} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: BAR_COLORS[index % BAR_COLORS.length],
                }}
              />
              <span className="truncate font-medium">{category.label}</span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {category.count} · {category.share}%
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{
                width: `${Math.max(category.share, 3)}%`,
                backgroundColor: BAR_COLORS[index % BAR_COLORS.length],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
