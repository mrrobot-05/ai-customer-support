export const PAGES = [
  "overview",
  "tickets",
  "events",
  "knowledge-base",
] as const

export type Page = (typeof PAGES)[number]

const HASHES: Record<Page, string> = {
  overview: "#/",
  tickets: "#/tickets",
  events: "#/events",
  "knowledge-base": "#/knowledge-base",
}

export function pageFromHash(): Page {
  const value = window.location.hash.replace(/^#\/?/, "").replace(/\/$/, "")
  return (PAGES as readonly string[]).includes(value)
    ? (value as Page)
    : "overview"
}

export function hashForPage(page: Page) {
  return HASHES[page]
}

export const PAGE_META: Record<Page, { label: string; description: string }> = {
  overview: {
    label: "Overview",
    description: "A live pulse on your support queue.",
  },
  tickets: {
    label: "Tickets",
    description: "Every conversation, triaged and ready.",
  },
  events: {
    label: "Activity",
    description: "The email pipeline, run by run.",
  },
  "knowledge-base": {
    label: "Knowledge base",
    description: "The source of truth behind every reply.",
  },
}
