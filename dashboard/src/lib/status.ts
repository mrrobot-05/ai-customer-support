const WORDS: Record<string, string> = {
  "paddle-boards": "Paddle boards",
  shelving: "Shelving",
  "returns-and-warranty": "Returns & warranty",
  shipping: "Shipping",
  other: "Other",
  open: "Open",
  answered: "Auto-answered",
  escalated: "Needs human",
  processing: "Processing",
  processed: "Processed",
  skipped: "Skipped",
  failed: "Failed",
}

export function humanize(value?: string | null) {
  if (!value) return "Uncategorised"
  if (WORDS[value]) return WORDS[value]
  return value
    .replace(/[-_]+/g, " ")
    .replace(/^\w/, (character) => character.toUpperCase())
}

export const TICKET_STATUSES = ["open", "answered", "escalated"] as const
export const EVENT_STATUSES = [
  "processed",
  "processing",
  "skipped",
  "failed",
] as const
