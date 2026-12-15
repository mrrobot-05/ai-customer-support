import { useState } from "react"
import {
  Activity,
  BookOpen,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  X,
} from "lucide-react"

import { Brand, BrandMark } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { timeAgo } from "@/lib/format"
import { useDashboard } from "@/lib/store"
import { type Page } from "@/lib/navigation"
import { cn } from "@/lib/utils"

const NAV = [
  { page: "overview" as Page, label: "Overview", icon: LayoutDashboard },
  { page: "tickets" as Page, label: "Tickets", icon: Inbox },
  { page: "events" as Page, label: "Activity", icon: Activity },
  { page: "knowledge-base" as Page, label: "Knowledge base", icon: BookOpen },
]

export function AppShell({
  page,
  onNavigate,
  onLogout,
  children,
}: {
  page: Page
  onNavigate: (page: Page) => void
  onLogout: () => void
  children: React.ReactNode
}) {
  const { tickets, events, knowledge, lastUpdated } = useDashboard()
  const [mobileOpen, setMobileOpen] = useState(false)

  const escalated = tickets.filter(
    (ticket) => ticket.status === "escalated"
  ).length
  const failed = events.filter((event) => event.status === "failed").length

  const counts: Record<Page, number> = {
    overview: 0,
    tickets: escalated,
    events: failed,
    "knowledge-base": knowledge.length,
  }

  function navigate(next: Page) {
    setMobileOpen(false)
    onNavigate(next)
  }

  return (
    <div className="min-h-svh">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-300 ease-out lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
          <Brand compact />
          <Button
            variant="ghost"
            size="icon"
            className="size-8 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="pretty-scroll flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5">
          <nav className="flex flex-col gap-1">
            <p className="mb-1 px-3 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Workspace
            </p>
            {NAV.map((item) => {
              const active = page === item.page
              const count = counts[item.page]
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => navigate(item.page)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                  )}
                >
                  {active ? (
                    <span className="absolute top-1/2 left-0 h-4 w-0.5 -translate-y-1/2 rounded-r-full bg-primary" />
                  ) : null}
                  <item.icon
                    className={cn(
                      "size-[17px] shrink-0",
                      active
                        ? "text-primary"
                        : "text-muted-foreground group-hover:text-foreground"
                    )}
                  />
                  <span className="flex-1 text-left">{item.label}</span>
                  {count > 0 ? (
                    <span
                      className={cn(
                        "min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-semibold tabular-nums",
                        item.page === "knowledge-base"
                          ? "bg-muted text-muted-foreground"
                          : item.page === "tickets"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {count > 99 ? "99+" : count}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </nav>

          <div className="mt-auto px-1">
            <div className="relative overflow-hidden rounded-xl border border-sidebar-border bg-gradient-to-br from-primary/10 via-transparent to-chart-2/10 p-3.5">
              <div className="flex items-center gap-2">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </span>
                <span className="text-xs font-semibold">AI triage active</span>
                <Sparkles className="ml-auto size-3.5 text-primary" />
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                Replies are grounded in your knowledge base. Sensitive threads
                escalate automatically.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 rounded-lg px-2 py-1.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
              AD
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">Administrator</p>
              <p className="truncate text-[11px] text-muted-foreground">
                Harbor &amp; Pine
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onLogout}
              title="Log out"
              aria-label="Log out"
              className="size-8 text-muted-foreground hover:text-destructive"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </aside>

      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
        />
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md md:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="size-9 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="size-4" />
          </Button>

          <div className="hidden items-center gap-2.5 sm:flex">
            <BrandMark className="size-6 lg:hidden" />
            <span className="text-sm font-semibold tracking-tight">
              {page === "overview"
                ? "Overview"
                : page === "tickets"
                  ? "Tickets"
                  : page === "events"
                    ? "Activity"
                    : "Knowledge base"}
            </span>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <span className="mr-1 hidden items-center gap-2 rounded-full border bg-card/60 px-2.5 py-1 text-[11px] text-muted-foreground md:inline-flex">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
              </span>
              {lastUpdated
                ? `Updated ${timeAgo(lastUpdated.toISOString())}`
                : "Syncing"}
            </span>
            <ThemeToggle />
            <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
            <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
              AD
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
