import { useState } from "react"
import {
  Activity,
  ChevronDown,
  CircleCheck,
  CircleSlash,
  CircleX,
  Copy,
  Database,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import { ErrorBanner } from "@/components/error-banner"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate, formatTime, timeAgo } from "@/lib/format"
import { eventCounts } from "@/lib/metrics"
import { EVENT_STATUSES, humanize } from "@/lib/status"
import { useDashboard } from "@/lib/store"
import type { SupportEvent } from "@/lib/types"
import { cn } from "@/lib/utils"

type Filter = "all" | (typeof EVENT_STATUSES)[number]

const STATS = [
  {
    key: "processed" as const,
    label: "Processed",
    icon: CircleCheck,
    tone: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  {
    key: "processing" as const,
    label: "Processing",
    icon: Activity,
    tone: "text-sky-600 dark:text-sky-400",
    bg: "bg-sky-500/10",
  },
  {
    key: "skipped" as const,
    label: "Skipped",
    icon: CircleSlash,
    tone: "text-muted-foreground",
    bg: "bg-muted",
  },
  {
    key: "failed" as const,
    label: "Failed",
    icon: CircleX,
    tone: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-500/10",
  },
]

function prettyResult(result: unknown) {
  if (result === null || result === undefined) return null
  try {
    return JSON.stringify(result, null, 2)
  } catch {
    return String(result)
  }
}

export function EventsPage() {
  const {
    events,
    loading,
    refreshing,
    polling,
    error,
    refresh,
    pollInbox,
    dismissError,
  } = useDashboard()
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<Filter>("all")
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const counts = eventCounts(events)

  const filtered = events.filter((event) => {
    if (filter !== "all" && event.status !== filter) return false
    if (!query.trim()) return true
    const haystack = [event.gmail_message_id, event.status, event.error ?? ""]
      .join(" ")
      .toLowerCase()
    return haystack.includes(query.trim().toLowerCase())
  })

  async function checkInbox() {
    await pollInbox()
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`${counts.total} pipeline runs`}
        title="Activity"
        description="Every email the poller has picked up, with the AI's result and any errors."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              disabled={refreshing}
              aria-label="Refresh data"
              className="h-9"
            >
              <RefreshCw className={refreshing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              size="sm"
              onClick={checkInbox}
              disabled={polling}
              className="h-9"
            >
              <Sparkles className={polling ? "animate-pulse" : ""} />
              {polling ? "Checking…" : "Check inbox"}
            </Button>
          </>
        }
      />

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => void refresh()}
          onDismiss={dismissError}
        />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((stat) => (
          <Card
            key={stat.key}
            className="animate-fade-up flex-row items-center gap-3 px-4 py-3.5"
          >
            <span
              className={cn(
                "grid size-9 place-items-center rounded-lg",
                stat.bg,
                stat.tone
              )}
            >
              <stat.icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-muted-foreground">
                {stat.label}
              </p>
              <p className="text-xl leading-tight font-semibold tabular-nums">
                {counts[stat.key]}
              </p>
            </div>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {counts.total === 0
                ? "0%"
                : `${Math.round((counts[stat.key] / counts.total) * 100)}%`}
            </span>
          </Card>
        ))}
      </div>

      <Card className="animate-fade-up overflow-hidden">
        <CardHeader className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search message ID or error…"
              aria-label="Search activity"
              className="h-9 bg-muted/40 pl-9"
            />
          </div>
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
            <FilterChip
              active={filter === "all"}
              label="All"
              count={counts.total}
              onClick={() => setFilter("all")}
            />
            {EVENT_STATUSES.map((status) => (
              <FilterChip
                key={status}
                active={filter === status}
                label={humanize(status)}
                count={counts[status]}
                onClick={() => setFilter(status)}
              />
            ))}
          </div>
        </CardHeader>

        <CardContent className="px-0">
          {loading ? (
            <div className="flex flex-col gap-3 p-4">
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <Skeleton key={row} className="h-11 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Database}
              title={
                events.length === 0 ? "No activity yet" : "No matching runs"
              }
              description={
                events.length === 0
                  ? "Run the inbox check and the pipeline's activity will appear here."
                  : "Try a different search term or status filter."
              }
              className="py-16"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10 pl-4" />
                  <TableHead>Status</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Attempts
                  </TableHead>
                  <TableHead className="hidden md:table-cell">Error</TableHead>
                  <TableHead className="pr-4 text-right">Received</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((event) => {
                  const expanded = expandedId === event.id
                  const result = prettyResult(event.result)
                  return [
                    <TableRow
                      key={event.id}
                      data-state={expanded ? "selected" : undefined}
                      onClick={() => setExpandedId(expanded ? null : event.id)}
                      className="cursor-pointer"
                    >
                      <TableCell className="pl-4">
                        <ChevronDown
                          className={cn(
                            "size-4 text-muted-foreground transition-transform",
                            expanded && "rotate-180"
                          )}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={event.status} />
                          {event.status === "failed" && event.attempts > 1 ? (
                            <span className="text-[10px] text-muted-foreground">
                              retried
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {event.gmail_message_id.slice(0, 18)}
                          {event.gmail_message_id.length > 18 ? "…" : ""}
                        </span>
                      </TableCell>
                      <TableCell className="hidden tabular-nums sm:table-cell">
                        {event.attempts}
                      </TableCell>
                      <TableCell className="hidden max-w-[260px] truncate text-xs text-muted-foreground md:table-cell">
                        {event.error ?? "—"}
                      </TableCell>
                      <TableCell className="pr-4 text-right text-xs text-muted-foreground">
                        <span title={formatDate(event.created_at)}>
                          {timeAgo(event.created_at)}
                        </span>
                      </TableCell>
                    </TableRow>,
                    expanded ? (
                      <TableRow
                        key={`${event.id}-detail`}
                        className="hover:bg-transparent"
                      >
                        <TableCell
                          colSpan={6}
                          className="bg-muted/20 px-4 py-4 whitespace-normal"
                        >
                          <EventDetail event={event} result={result} />
                        </TableCell>
                      </TableRow>
                    ) : null,
                  ]
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="animate-fade-up flex-row items-start gap-3 border-dashed px-4 py-3.5">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Activity className="size-4" />
        </span>
        <div>
          <p className="text-xs font-medium">How the pipeline works</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            The poller claims each Gmail message, stores it against a ticket,
            asks the AI for a decision, sends the reply, and records a
            processed, skipped, or failed run. Failed runs retry up to three
            times.
          </p>
        </div>
      </Card>
    </div>
  )
}

function EventDetail({
  event,
  result,
}: {
  event: SupportEvent
  result: string | null
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <div className="flex flex-col gap-3">
        <div>
          <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
            Gmail message
          </p>
          <div className="mt-1 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-md border bg-card px-2 py-1.5 font-mono text-[11px]">
              {event.gmail_message_id}
            </code>
            <Button
              variant="outline"
              size="icon"
              className="size-7 shrink-0"
              onClick={() =>
                void navigator.clipboard?.writeText(event.gmail_message_id)
              }
              aria-label="Copy message ID"
            >
              <Copy className="size-3" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
              Started
            </p>
            <p className="mt-0.5">{formatDate(event.created_at)}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
              Finished
            </p>
            <p className="mt-0.5">
              {event.processed_at ? formatDate(event.processed_at) : "—"}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
              Attempts
            </p>
            <p className="mt-0.5 tabular-nums">{event.attempts}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
              Recorded at
            </p>
            <p className="mt-0.5">{formatTime(event.created_at)}</p>
          </div>
        </div>

        {event.error ? (
          <div className="rounded-lg border border-rose-500/25 bg-rose-500/5 px-3 py-2">
            <p className="text-[10px] font-semibold tracking-wide text-rose-700 uppercase dark:text-rose-300">
              Error
            </p>
            <p className="mt-0.5 font-mono text-[11px] break-words text-muted-foreground">
              {event.error}
            </p>
          </div>
        ) : null}
      </div>

      <div className="min-w-0">
        <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
          Result
        </p>
        {result ? (
          <pre className="pretty-scroll mt-1 max-h-56 overflow-auto rounded-lg border bg-card p-3 font-mono text-[11px] leading-relaxed">
            {result}
          </pre>
        ) : (
          <p className="mt-1 rounded-lg border border-dashed bg-card/50 px-3 py-6 text-center text-xs text-muted-foreground">
            No result was recorded for this run.
          </p>
        )}
      </div>
    </div>
  )
}

function FilterChip({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean
  label: string
  count: number
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
        active
          ? "border-transparent bg-primary text-primary-foreground"
          : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      {label}
      <span
        className={cn(
          "rounded-full px-1 text-[10px] tabular-nums",
          active ? "bg-primary-foreground/20" : "bg-muted"
        )}
      >
        {count}
      </span>
    </button>
  )
}
