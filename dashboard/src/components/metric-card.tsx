import type { LucideIcon } from "lucide-react"

import { Card } from "@/components/ui/card"
import { Sparkline } from "@/components/charts"
import { cn } from "@/lib/utils"

const TONES = {
  emerald: {
    icon: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    spark: "text-emerald-500",
  },
  sky: {
    icon: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    spark: "text-sky-500",
  },
  amber: {
    icon: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    spark: "text-amber-500",
  },
  violet: {
    icon: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    spark: "text-violet-500",
  },
  rose: {
    icon: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    spark: "text-rose-500",
  },
} as const

export type MetricTone = keyof typeof TONES

export function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  spark,
  delay,
}: {
  label: string
  value: string | number
  hint: string
  icon: LucideIcon
  tone: MetricTone
  spark: number[]
  delay?: string
}) {
  const palette = TONES[tone]

  return (
    <Card
      className={cn(
        "animate-fade-up gap-0 overflow-hidden py-5 shadow-xs transition-shadow hover:shadow-md",
        delay
      )}
    >
      <div className="flex items-start justify-between gap-3 px-5">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-muted-foreground">
            {label}
          </p>
          <p className="mt-2 text-[28px] leading-none font-semibold tracking-tight tabular-nums">
            {value}
          </p>
        </div>
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl",
            palette.icon
          )}
        >
          <Icon className="size-[18px]" />
        </span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3 px-5">
        <p className="text-xs text-muted-foreground">{hint}</p>
        <Sparkline
          values={spark}
          className={cn("h-8 w-20 shrink-0", palette.spark)}
        />
      </div>
    </Card>
  )
}
