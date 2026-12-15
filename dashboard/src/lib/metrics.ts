import { humanize } from "./status"
import type { SupportEvent, Ticket } from "./types"

export function ticketCounts(tickets: Ticket[]) {
  return {
    total: tickets.length,
    open: tickets.filter((ticket) => ticket.status === "open").length,
    answered: tickets.filter((ticket) => ticket.status === "answered").length,
    escalated: tickets.filter((ticket) => ticket.status === "escalated").length,
  }
}

export function eventCounts(events: SupportEvent[]) {
  return {
    total: events.length,
    processed: events.filter((event) => event.status === "processed").length,
    skipped: events.filter((event) => event.status === "skipped").length,
    failed: events.filter((event) => event.status === "failed").length,
    processing: events.filter((event) => event.status === "processing").length,
  }
}

export function automationRate(tickets: Ticket[]) {
  const counts = ticketCounts(tickets)
  const handled = counts.answered + counts.escalated
  return handled === 0 ? 0 : Math.round((counts.answered / handled) * 100)
}

export type DayBucket = {
  key: string
  label: string
  tickets: number
  events: number
  processed: number
  escalated: number
  answered: number
}

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function lastSevenDays(
  tickets: Ticket[],
  events: SupportEvent[]
): DayBucket[] {
  const buckets = new Map<string, DayBucket>()
  const days: Date[] = []

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - offset)
    days.push(date)
    buckets.set(dayKey(date), {
      key: dayKey(date),
      label: date.toLocaleDateString(undefined, { weekday: "short" }),
      tickets: 0,
      events: 0,
      processed: 0,
      escalated: 0,
      answered: 0,
    })
  }

  for (const ticket of tickets) {
    const bucket = buckets.get(dayKey(new Date(ticket.updated_at)))
    if (!bucket) continue
    bucket.tickets += 1
    if (ticket.status === "escalated") bucket.escalated += 1
    if (ticket.status === "answered") bucket.answered += 1
  }

  for (const event of events) {
    const bucket = buckets.get(dayKey(new Date(event.created_at)))
    if (!bucket) continue
    bucket.events += 1
    if (event.status === "processed") bucket.processed += 1
  }

  return days.map((date) => buckets.get(dayKey(date))!)
}

export type CategorySlice = {
  key: string
  label: string
  count: number
  share: number
}

export function categoryBreakdown(tickets: Ticket[]): CategorySlice[] {
  const counts = new Map<string, number>()
  for (const ticket of tickets) {
    const key = ticket.category ?? "uncategorised"
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const total = tickets.length || 1
  return [...counts.entries()]
    .map(([key, count]) => ({
      key,
      label: humanize(key),
      count,
      share: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count)
}

export function needsAttention(tickets: Ticket[]) {
  return [...tickets]
    .filter((ticket) => ticket.status === "escalated")
    .sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    )
}
