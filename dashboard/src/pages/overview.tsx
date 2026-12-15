import { useState } from "react"
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Inbox,
  MessageSquareWarning,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TimerReset,
} from "lucide-react"

import { ActivityChart, CategoryBars, DonutChart } from "@/components/charts"
import { EmptyState } from "@/components/empty-state"
import { ErrorBanner } from "@/components/error-banner"
import { MetricCard } from "@/components/metric-card"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCount, greeting, initials, timeAgo } from "@/lib/format"
import {
  automationRate,
  categoryBreakdown,
  eventCounts,
  lastSevenDays,
  needsAttention,
  ticketCounts,
} from "@/lib/metrics"
import type { Page } from "@/lib/navigation"
import { humanize } from "@/lib/status"
import { useDashboard } from "@/lib/store"

const TODAY = new Date().toLocaleDateString(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
})

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Card key={item} className="gap-0 py-5">
            <div className="flex items-start justify-between px-5">
              <div className="flex flex-col gap-3">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-7 w-12" />
              </div>
              <Skeleton className="size-10 rounded-xl" />
            </div>
            <div className="mt-4 flex items-center justify-between px-5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-20" />
            </div>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-52" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-48 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-40" />
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-6">
            <Skeleton className="size-40 rounded-full" />
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-48" />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

export function OverviewPage({
  onNavigate,
}: {
  onNavigate: (page: Page) => void
}) {
  const {
    tickets,
    events,
    loading,
    refreshing,
    polling,
    error,
    refresh,
    pollInbox,
    dismissError,
  } = useDashboard()
  const [lastPoll, setLastPoll] = useState<number | null>(null)

  const counts = ticketCounts(tickets)
  const runs = eventCounts(events)
  const days = lastSevenDays(tickets, events)
  const categories = categoryBreakdown(tickets)
  const attention = needsAttention(tickets)
  const rate = automationRate(tickets)
  const recent = [...tickets]
    .sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    )
    .slice(0, 6)

  async function checkInbox() {
    const result = await pollInbox()
    if (result !== null) setLastPoll(result)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`${greeting()} · ${TODAY}`}
        title={
          <span className="text-gradient">
            Here&apos;s what needs you today.
          </span>
        }
        description="Tickets, AI replies, and the email pipeline — all in one calm view."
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
              {polling ? "Checking inbox…" : "Check inbox"}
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

      {lastPoll !== null ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-4" />
          {lastPoll === 0
            ? "Inbox checked — no new messages."
            : `Inbox checked — ${lastPoll} new ${lastPoll === 1 ? "message" : "messages"} handled.`}
        </div>
      ) : null}

      {loading ? (
        <OverviewSkeleton />
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Open tickets"
              value={formatCount(counts.open)}
              hint={`${counts.total} total conversations`}
              icon={Inbox}
              tone="sky"
              spark={days.map((day) => day.tickets)}
              delay="delay-75"
            />
            <MetricCard
              label="Needs human"
              value={formatCount(counts.escalated)}
              hint={
                counts.escalated === 0
                  ? "Nothing waiting on your team"
                  : "Escalated for a human reply"
              }
              icon={ShieldAlert}
              tone="amber"
              spark={days.map((day) => day.escalated)}
              delay="delay-150"
            />
            <MetricCard
              label="Auto-answered"
              value={formatCount(counts.answered)}
              hint={`${rate}% of handled tickets`}
              icon={Sparkles}
              tone="emerald"
              spark={days.map((day) => day.answered)}
              delay="delay-225"
            />
            <MetricCard
              label="Emails handled"
              value={formatCount(runs.processed)}
              hint={
                runs.failed > 0
                  ? `${runs.failed} failed pipeline runs`
                  : "Pipeline is healthy"
              }
              icon={TimerReset}
              tone={runs.failed > 0 ? "rose" : "violet"}
              spark={days.map((day) => day.processed)}
              delay="delay-300"
            />
          </section>

          <section className="grid gap-4 xl:grid-cols-3">
            <Card className="animate-fade-up xl:col-span-2">
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <CardTitle>Support activity</CardTitle>
                  <CardDescription>
                    Emails handled and ticket updates over the last seven days.
                  </CardDescription>
                </div>
                <span className="mt-1 hidden rounded-full border bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:inline">
                  Live
                </span>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col">
                <ActivityChart data={days} />
              </CardContent>
            </Card>

            <Card className="animate-fade-up delay-75">
              <CardHeader>
                <CardTitle>Queue health</CardTitle>
                <CardDescription>
                  Where every ticket stands right now.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                <DonutChart
                  centerValue={formatCount(counts.total)}
                  centerLabel="tickets"
                  segments={[
                    {
                      label: "Auto-answered",
                      value: counts.answered,
                      color: "var(--chart-1)",
                    },
                    {
                      label: "Needs human",
                      value: counts.escalated,
                      color: "var(--chart-3)",
                    },
                    {
                      label: "Open",
                      value: counts.open,
                      color: "var(--chart-2)",
                    },
                  ]}
                />
                <div className="flex flex-col gap-2.5">
                  {[
                    {
                      label: "Auto-answered",
                      value: counts.answered,
                      color: "var(--chart-1)",
                    },
                    {
                      label: "Needs human",
                      value: counts.escalated,
                      color: "var(--chart-3)",
                    },
                    {
                      label: "Open",
                      value: counts.open,
                      color: "var(--chart-2)",
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center gap-2.5 text-sm"
                    >
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      <span className="flex-1 text-muted-foreground">
                        {row.label}
                      </span>
                      <span className="font-medium tabular-nums">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="flex-col items-stretch gap-2 border-t pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted-foreground">
                    Automation rate
                  </span>
                  <span className="font-semibold tabular-nums">{rate}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-500"
                    style={{ width: `${rate}%` }}
                  />
                </div>
              </CardFooter>
            </Card>
          </section>

          <section className="grid gap-4 xl:grid-cols-3">
            <Card className="animate-fade-up">
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <CardTitle className="flex items-center gap-2">
                    Needs attention
                    {counts.escalated > 0 ? (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        {counts.escalated}
                      </span>
                    ) : null}
                  </CardTitle>
                  <CardDescription>
                    Conversations the AI handed to your team.
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigate("tickets")}
                  className="h-7 shrink-0 text-xs text-muted-foreground"
                >
                  View all
                  <ArrowRight className="size-3.5" />
                </Button>
              </CardHeader>
              <CardContent>
                {attention.length === 0 ? (
                  <EmptyState
                    icon={CheckCircle2}
                    title="All clear"
                    description="No escalations are waiting. The AI is handling the queue."
                    className="py-8"
                  />
                ) : (
                  <div className="flex flex-col divide-y divide-border">
                    {attention.slice(0, 4).map((ticket) => (
                      <button
                        key={ticket.id}
                        type="button"
                        onClick={() => onNavigate("tickets")}
                        className="group flex items-start gap-3 py-3.5 text-left transition-colors first:pt-0 last:pb-0 hover:bg-muted/30"
                      >
                        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                          <MessageSquareWarning className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium">
                              {ticket.subject || "No subject"}
                            </span>
                            <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">
                              {timeAgo(ticket.updated_at)}
                            </span>
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {ticket.proposed_action || ticket.customer_email}
                          </span>
                        </span>
                        <ArrowUpRight className="mt-1 size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="animate-fade-up delay-75">
              <CardHeader>
                <CardTitle>Top categories</CardTitle>
                <CardDescription>
                  What customers are writing in about.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CategoryBars categories={categories} />
              </CardContent>
            </Card>

            <Card className="animate-fade-up delay-150">
              <CardHeader>
                <CardTitle>Pipeline health</CardTitle>
                <CardDescription>Latest email processing runs.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {[
                  {
                    label: "Processed",
                    value: runs.processed,
                    color: "var(--chart-1)",
                  },
                  {
                    label: "Skipped",
                    value: runs.skipped,
                    color: "var(--chart-2)",
                  },
                  {
                    label: "Failed",
                    value: runs.failed,
                    color: "var(--chart-5)",
                  },
                  {
                    label: "In progress",
                    value: runs.processing,
                    color: "var(--chart-4)",
                  },
                ].map((row) => {
                  const share = runs.total ? (row.value / runs.total) * 100 : 0
                  return (
                    <div key={row.label} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-muted-foreground">
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                          {row.label}
                        </span>
                        <span className="font-medium tabular-nums">
                          {row.value}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-[width] duration-500"
                          style={{
                            width: `${share}%`,
                            backgroundColor: row.color,
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {runs.total} runs recorded in the latest batch.
                </p>
              </CardContent>
            </Card>
          </section>

          <Card className="animate-fade-up overflow-hidden">
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <CardTitle>Recent conversations</CardTitle>
                <CardDescription>
                  The latest updates across your queue.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigate("tickets")}
                className="h-8 shrink-0 text-xs"
              >
                All tickets
                <ArrowRight className="size-3.5" />
              </Button>
            </CardHeader>
            <CardContent className="px-0">
              {recent.length === 0 ? (
                <EmptyState
                  icon={Inbox}
                  title="No tickets yet"
                  description="When a customer email arrives, it will show up here with a drafted reply."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6">Conversation</TableHead>
                      <TableHead className="hidden sm:table-cell">
                        Customer
                      </TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">
                        Category
                      </TableHead>
                      <TableHead className="pr-6 text-right">Updated</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recent.map((ticket) => (
                      <TableRow
                        key={ticket.id}
                        onClick={() => onNavigate("tickets")}
                        className="cursor-pointer"
                      >
                        <TableCell className="max-w-[320px] pl-6">
                          <div className="flex items-center gap-3">
                            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
                              {initials(ticket.customer_email)}
                            </span>
                            <span className="truncate font-medium">
                              {ticket.subject || "No subject"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden max-w-[220px] truncate text-muted-foreground sm:table-cell">
                          {ticket.customer_email}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={ticket.status} />
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground md:table-cell">
                          {ticket.category ? humanize(ticket.category) : "—"}
                        </TableCell>
                        <TableCell className="pr-6 text-right text-muted-foreground">
                          {timeAgo(ticket.updated_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
