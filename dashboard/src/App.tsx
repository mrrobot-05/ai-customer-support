import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { BrandMark } from "@/components/brand"
import { api, isLoggedIn, logout } from "@/lib/api"
import { hashForPage, pageFromHash, type Page } from "@/lib/navigation"
import { DashboardProvider } from "@/lib/store"
import { EventsPage } from "@/pages/events"
import { KnowledgeBasePage } from "@/pages/knowledge-base"
import { LoginPage } from "@/pages/login"
import { OverviewPage } from "@/pages/overview"
import { TicketsPage } from "@/pages/tickets"

type Session = "checking" | "authenticated" | "anonymous"

export default function App() {
  const [session, setSession] = useState<Session>(() =>
    isLoggedIn() ? "checking" : "anonymous"
  )
  const [page, setPage] = useState<Page>(() => pageFromHash())

  useEffect(() => {
    const onHashChange = () => setPage(pageFromHash())
    window.addEventListener("hashchange", onHashChange)
    return () => window.removeEventListener("hashchange", onHashChange)
  }, [])

  useEffect(() => {
    if (session !== "checking") return
    let active = true

    api("/login")
      .then(() => {
        if (active) setSession("authenticated")
      })
      .catch(() => {
        if (!active) return
        logout()
        setSession("anonymous")
      })

    return () => {
      active = false
    }
  }, [session])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [page])

  function navigate(next: Page) {
    const hash = hashForPage(next)
    if (window.location.hash !== hash) {
      window.location.hash = hash
    }
    setPage(next)
  }

  function logOut() {
    logout()
    setSession("anonymous")
    window.location.hash = hashForPage("overview")
    setPage("overview")
  }

  if (session === "checking") {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-5 bg-background">
        <div className="animate-pulse">
          <BrandMark className="size-12 shadow-lg shadow-primary/20" />
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" />
          Checking your session…
        </div>
      </div>
    )
  }

  if (session === "anonymous") {
    return <LoginPage onLogin={() => setSession("authenticated")} />
  }

  return (
    <DashboardProvider>
      <AppShell page={page} onNavigate={navigate} onLogout={logOut}>
        <div key={page} className="animate-fade-in">
          {page === "overview" ? <OverviewPage onNavigate={navigate} /> : null}
          {page === "tickets" ? <TicketsPage /> : null}
          {page === "events" ? <EventsPage /> : null}
          {page === "knowledge-base" ? <KnowledgeBasePage /> : null}
        </div>
      </AppShell>
    </DashboardProvider>
  )
}
