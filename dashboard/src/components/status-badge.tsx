import { cn } from "@/lib/utils"
import { humanize } from "@/lib/status"

type Tone = {
  className: string
  dot: string
  pulse?: boolean
}

const TONES: Record<string, Tone> = {
  escalated: {
    className:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  failed: {
    className:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
  },
  answered: {
    className:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  processed: {
    className:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  open: {
    className: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    dot: "bg-sky-500",
  },
  processing: {
    className: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    dot: "bg-sky-500",
    pulse: true,
  },
  skipped: {
    className: "border-border bg-muted/60 text-muted-foreground",
    dot: "bg-muted-foreground/60",
  },
}

const FALLBACK: Tone = {
  className: "border-border bg-muted/60 text-muted-foreground",
  dot: "bg-muted-foreground/60",
}

export function StatusBadge({
  status,
  className,
}: {
  status: string
  className?: string
}) {
  const tone = TONES[status] ?? FALLBACK
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
        tone.className,
        className
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          tone.dot,
          tone.pulse && "animate-pulse"
        )}
      />
      {humanize(status)}
    </span>
  )
}
