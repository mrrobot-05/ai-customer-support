import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Inbox,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Sparkles,
  Wand2,
} from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import { ErrorBanner } from "@/components/error-banner"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { formatDate, initials, timeAgo } from "@/lib/format"
import { ticketCounts } from "@/lib/metrics"
import { humanize } from "@/lib/status"
import { useDashboard } from "@/lib/store"
import type { Message, Ticket } from "@/lib/types"
import { cn } from "@/lib/utils"

type Filter = "all" | "escalated" | "open" | "answered"

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "escalated", label: "Needs human" },
  { value: "open", label: "Open" },
  { value: "answered", label: "Auto-answered" },
]

function emailLink(ticket: Ticket) {
  return `https://mail.google.com/mail/u/0/#all/${encodeURIComponent(ticket.gmail_thread_id)}`
}

export function TicketsPage() {
  const {
    tickets,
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
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [mobileDetail, setMobileDetail] = useState(false)

  const counts = ticketCounts(tickets)
  const isDesktop = window.matchMedia("(min-width: 1024px)").matches
  const activeId = selectedId ?? (isDesktop ? (tickets[0]?.id ?? null) : null)
  const selected = tickets.find((ticket) => ticket.id === activeId) ?? null

  const filtered = tickets
    .filter((ticket) => {
      if (filter !== "all" && ticket.status !== filter) return false
      if (!query.trim()) return true
      const haystack = [
        ticket.subject,
        ticket.customer_email,
        ticket.category,
        ticket.proposed_action,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      return haystack.includes(query.trim().toLowerCase())
    })
    .sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    )

  function openTicket(ticket: Ticket) {
    setSelectedId(ticket.id)
    setMobileDetail(true)
  }

  async function checkInbox() {
    await pollInbox()
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`${counts.total} conversations`}
        title="Tickets"
        description="Read the full thread, see the AI's reasoning, and step in when a customer needs a person."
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

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(320px,390px)_minmax(0,1fr)]">
        <Card
          className={cn(
            "animate-fade-up gap-0 overflow-hidden py-0 lg:sticky lg:top-20 lg:h-[calc(100svh-8rem)]",
            mobileDetail ? "hidden lg:flex" : "flex"
          )}
        >
          <CardHeader className="gap-3 border-b px-4 py-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search tickets…"
                aria-label="Search tickets"
                className="h-9 bg-muted/40 pl-9"
              />
            </div>
            <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
              {FILTERS.map((item) => {
                const count =
                  item.value === "all"
                    ? counts.total
                    : counts[item.value as Exclude<Filter, "all">]
                const active = filter === item.value
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setFilter(item.value)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                      active
                        ? "border-transparent bg-primary text-primary-foreground"
                        : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {item.label}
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
              })}
            </div>
          </CardHeader>

          <div className="pretty-scroll flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex flex-col gap-1 p-3">
                {[0, 1, 2, 3, 4].map((row) => (
                  <div key={row} className="flex items-start gap-3 p-2">
                    <Skeleton className="size-9 rounded-full" />
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-3 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title={
                  tickets.length === 0
                    ? "No tickets yet"
                    : "No matching tickets"
                }
                description={
                  tickets.length === 0
                    ? "New customer emails will appear here once the poller runs."
                    : "Try a different search or filter."
                }
              />
            ) : (
              <div className="divide-y divide-border">
                {filtered.map((ticket) => (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => openTicket(ticket)}
                    className={cn(
                      "relative flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40",
                      ticket.id === activeId && "bg-muted/60"
                    )}
                  >
                    {ticket.id === activeId ? (
                      <span className="absolute inset-y-2 left-0 w-0.5 rounded-r-full bg-primary" />
                    ) : null}
                    <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border bg-card text-[10px] font-semibold text-muted-foreground">
                      {initials(ticket.customer_email)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="line-clamp-2 text-[13px] font-medium">
                          {ticket.subject || "No subject"}
                        </span>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {timeAgo(ticket.updated_at)}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                        {ticket.customer_email}
                      </span>
                      <span className="mt-2 flex items-center gap-1.5">
                        <StatusBadge status={ticket.status} />
                        {ticket.category ? (
                          <span className="rounded-full border bg-card px-2 py-0.5 text-[10px] text-muted-foreground">
                            {humanize(ticket.category)}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card
          className={cn(
            "animate-fade-up gap-0 overflow-hidden py-0 delay-75 lg:h-[calc(100svh-8rem)]",
            mobileDetail ? "flex" : "hidden lg:flex"
          )}
        >
          {!selected ? (
            <div className="grid flex-1 place-items-center">
              <EmptyState
                icon={Mail}
                title="Select a conversation"
                description="Pick a ticket on the left to read the thread and the AI's proposed reply."
                className="max-w-sm"
              />
            </div>
          ) : (
            <>
              <div className="border-b px-5 py-4">
                <div className="flex items-start gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="-ml-1 size-8 shrink-0 lg:hidden"
                    onClick={() => setMobileDetail(false)}
                    aria-label="Back to ticket list"
                  >
                    <ArrowLeft className="size-4" />
                  </Button>
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                    {initials(selected.customer_email)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="min-w-0 truncate text-[15px] font-semibold">
                        {selected.subject || "No subject"}
                      </h2>
                      <StatusBadge status={selected.status} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {selected.customer_email}
                      {selected.category
                        ? ` · ${humanize(selected.category)}`
                        : ""}
                      {` · updated ${timeAgo(selected.updated_at)}`}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="hidden shrink-0 sm:inline-flex"
                  >
                    <a
                      href={emailLink(selected)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open in Gmail
                      <ArrowUpRight className="size-3.5" />
                    </a>
                  </Button>
                </div>

                {selected.status === "escalated" && selected.proposed_action ? (
                  <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2.5">
                    <Wand2 className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-300">
                        Proposed next step
                      </p>
                      <p className="mt-0.5 text-sm text-foreground/90">
                        {selected.proposed_action}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>

              <TicketMessages key={selected.id} ticketId={selected.id} />

              <div className="flex items-center gap-2 border-t bg-card px-4 py-3">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                <p className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
                  Replies are sent from your support inbox. The AI drafts, the
                  pipeline reviews, you decide.
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="h-7 shrink-0 px-2 text-xs"
                >
                  <a
                    href={emailLink(selected)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="sm:hidden">Gmail</span>
                    <span className="hidden sm:inline">Open thread</span>
                    <ArrowUpRight className="size-3.5" />
                  </a>
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}

function TicketMessages({ ticketId }: { ticketId: number }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    api<Message[]>(`/tickets/${ticketId}/messages`)
      .then((result) => {
        if (!active) return
        setMessages(result)
        setError(null)
      })
      .catch((reason: unknown) => {
        if (!active) return
        setError(reason instanceof Error ? reason.message : String(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [ticketId, nonce])

  useEffect(() => {
    const node = scrollRef.current
    if (node && !loading) {
      node.scrollTop = node.scrollHeight
    }
  }, [messages, loading])

  function retry() {
    setLoading(true)
    setError(null)
    setNonce((value) => value + 1)
  }

  return (
    <>
      {error ? (
        <ErrorBanner message={error} className="m-4 mb-0" onRetry={retry} />
      ) : null}

      <div
        ref={scrollRef}
        className="pretty-scroll flex-1 space-y-4 overflow-y-auto bg-muted/20 p-4 sm:p-5"
      >
        {loading ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-24 w-3/4 rounded-2xl" />
            <Skeleton className="ml-auto h-20 w-2/3 rounded-2xl" />
            <Skeleton className="h-28 w-3/4 rounded-2xl" />
          </div>
        ) : messages.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No messages recorded"
            description="This ticket has no stored messages yet. Open it in Gmail to view the thread."
            className="py-10"
          />
        ) : (
          messages.map((message) => {
            const outgoing = message.direction === "out"
            return (
              <div
                key={message.id}
                className={cn(
                  "flex gap-2.5",
                  outgoing ? "justify-end" : "justify-start"
                )}
              >
                {!outgoing ? (
                  <span className="mt-auto grid size-7 shrink-0 place-items-center rounded-full border bg-card text-[9px] font-semibold text-muted-foreground">
                    {initials(message.from_address)}
                  </span>
                ) : null}
                <div
                  className={cn(
                    "max-w-[85%] sm:max-w-[78%]",
                    outgoing ? "items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs",
                      outgoing
                        ? "rounded-br-sm bg-primary text-primary-foreground"
                        : "rounded-bl-sm border bg-card"
                    )}
                  >
                    <p className="text-[10px] font-medium opacity-60">
                      {outgoing
                        ? "Harbor & Pine support"
                        : message.from_address}
                      {" · "}
                      {formatDate(message.created_at)}
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap">{message.body}</p>
                  </div>
                </div>
                {outgoing ? (
                  <span className="mt-auto grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-[9px] font-semibold text-primary">
                    HP
                  </span>
                ) : null}
              </div>
            )
          })
        )}
      </div>
    </>
  )
}
