import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { api } from "./api"
import type { Entry, PollResult, SupportEvent, Ticket } from "./types"

type DashboardContextValue = {
  tickets: Ticket[]
  events: SupportEvent[]
  knowledge: Entry[]
  loading: boolean
  refreshing: boolean
  polling: boolean
  error: string | null
  lastUpdated: Date | null
  refresh: (options?: { silent?: boolean }) => Promise<void>
  pollInbox: () => Promise<number | null>
  updateKnowledgeEntry: (entry: Entry) => void
  dismissError: () => void
}

const DashboardContext = createContext<DashboardContextValue | undefined>(
  undefined
)

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

async function fetchDashboard() {
  const [tickets, events, knowledge] = await Promise.all([
    api<Ticket[]>("/tickets"),
    api<SupportEvent[]>("/events"),
    api<Entry[]>("/knowledge-base"),
  ])
  return { tickets, events, knowledge }
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [events, setEvents] = useState<SupportEvent[]>([])
  const [knowledge, setKnowledge] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [polling, setPolling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const refresh = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) setRefreshing(true)
    try {
      const data = await fetchDashboard()
      if (!mounted.current) return
      setTickets(data.tickets)
      setEvents(data.events)
      setKnowledge(data.knowledge)
      setError(null)
      setLastUpdated(new Date())
    } catch (error) {
      if (mounted.current) setError(messageOf(error))
    } finally {
      if (mounted.current) {
        setRefreshing(false)
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchDashboard()
      .then((data) => {
        if (!active) return
        setTickets(data.tickets)
        setEvents(data.events)
        setKnowledge(data.knowledge)
        setError(null)
        setLastUpdated(new Date())
      })
      .catch((error: unknown) => {
        if (active) setError(messageOf(error))
      })
      .finally(() => {
        if (active) {
          setRefreshing(false)
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refresh({ silent: true })
      }
    }, 60_000)
    return () => window.clearInterval(interval)
  }, [refresh])

  const pollInbox = useCallback(async () => {
    setPolling(true)
    try {
      const result = await api<PollResult>("/poll", { method: "POST" })
      await refresh({ silent: true })
      return result.messages
    } catch (error) {
      if (mounted.current) setError(messageOf(error))
      return null
    } finally {
      if (mounted.current) setPolling(false)
    }
  }, [refresh])

  const updateKnowledgeEntry = useCallback((entry: Entry) => {
    setKnowledge((current) =>
      current.map((item) =>
        item.id === entry.id ? { ...item, ...entry } : item
      )
    )
  }, [])

  const dismissError = useCallback(() => setError(null), [])

  const value = useMemo(
    () => ({
      tickets,
      events,
      knowledge,
      loading,
      refreshing,
      polling,
      error,
      lastUpdated,
      refresh,
      pollInbox,
      updateKnowledgeEntry,
      dismissError,
    }),
    [
      tickets,
      events,
      knowledge,
      loading,
      refreshing,
      polling,
      error,
      lastUpdated,
      refresh,
      pollInbox,
      updateKnowledgeEntry,
      dismissError,
    ]
  )

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  )
}

export function useDashboard() {
  const context = useContext(DashboardContext)
  if (!context) {
    throw new Error("useDashboard must be used within a DashboardProvider")
  }
  return context
}
