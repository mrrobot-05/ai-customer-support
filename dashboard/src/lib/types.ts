export type SupportEvent = {
  id: number
  gmail_message_id: string
  status: string
  attempts: number
  error: string | null
  result: unknown
  created_at: string
  processed_at: string | null
}

export type Ticket = {
  id: number
  gmail_thread_id: string
  subject: string
  customer_email: string
  category: string | null
  status: string
  proposed_action: string | null
  created_at: string
  updated_at: string
}

export type Message = {
  id: number
  direction: "in" | "out"
  from_address: string
  body: string
  created_at: string
}

export type Entry = {
  id: number
  section: string
  title: string
  content: string
  updated_at: string
}

export type PollResult = {
  messages: number
}
