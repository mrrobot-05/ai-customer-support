import { useEffect, useState } from "react"
import {
  ArrowLeft,
  BookOpen,
  Check,
  FileText,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Sparkles,
} from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import { ErrorBanner } from "@/components/error-banner"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/lib/api"
import { timeAgo } from "@/lib/format"
import { humanize } from "@/lib/status"
import { useDashboard } from "@/lib/store"
import type { Entry } from "@/lib/types"
import { cn } from "@/lib/utils"

export function KnowledgeBasePage() {
  const {
    knowledge,
    loading,
    refreshing,
    error,
    refresh,
    updateKnowledgeEntry,
    dismissError,
  } = useDashboard()
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [dirty, setDirty] = useState(false)
  const [mobileEditor, setMobileEditor] = useState(false)

  const isDesktop = window.matchMedia("(min-width: 1024px)").matches
  const activeId = selectedId ?? (isDesktop ? (knowledge[0]?.id ?? null) : null)
  const selected = knowledge.find((entry) => entry.id === activeId) ?? null

  const term = query.trim().toLowerCase()
  const filtered = term
    ? knowledge.filter((entry) =>
        [entry.section, entry.title, entry.content]
          .join(" ")
          .toLowerCase()
          .includes(term)
      )
    : knowledge

  const sections = [...new Set(filtered.map((entry) => entry.section))]
  const sectionCount = new Set(knowledge.map((entry) => entry.section)).size

  function selectEntry(entry: Entry) {
    if (dirty && !window.confirm("Discard unsaved changes?")) return
    setSelectedId(entry.id)
    setDirty(false)
    setMobileEditor(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`${knowledge.length} entries · ${sectionCount} sections`}
        title="Knowledge base"
        description="The source of truth behind every AI reply. Edit an entry and the next answer gets better."
        actions={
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
        }
      />

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => void refresh()}
          onDismiss={dismissError}
        />
      ) : null}

      <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Sparkles className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold">Grounded answers</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            The AI reads these entries when drafting a reply. If the knowledge
            base does not cover a question, the ticket escalates instead of
            guessing.
          </p>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card
          className={cn(
            "animate-fade-up gap-0 overflow-hidden py-0 lg:sticky lg:top-20 lg:flex lg:h-[calc(100svh-8rem)] lg:flex-col",
            mobileEditor ? "hidden lg:flex" : "flex"
          )}
        >
          <CardHeader className="border-b p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search entries…"
                aria-label="Search knowledge base"
                className="h-9 bg-muted/40 pl-9"
              />
            </div>
          </CardHeader>

          <div className="pretty-scroll flex-1 overflow-y-auto p-3">
            {loading ? (
              <div className="flex flex-col gap-2">
                {[0, 1, 2, 3, 4, 5].map((row) => (
                  <Skeleton key={row} className="h-8 w-full" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title={
                  knowledge.length === 0 ? "No entries yet" : "Nothing found"
                }
                description={
                  knowledge.length === 0
                    ? "Seed the knowledge base to give the AI something to work with."
                    : "Try another search term."
                }
                className="py-10"
              />
            ) : (
              <nav className="flex flex-col gap-4">
                {sections.map((section) => {
                  const entries = filtered.filter(
                    (entry) => entry.section === section
                  )
                  return (
                    <div key={section} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2 px-2">
                        <p className="text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                          {humanize(section)}
                        </p>
                        <span className="text-[10px] text-muted-foreground tabular-nums">
                          {entries.length}
                        </span>
                      </div>
                      {entries.map((entry) => {
                        const active = entry.id === activeId
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => selectEntry(entry)}
                            aria-current={active ? "true" : undefined}
                            className={cn(
                              "group flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors",
                              active
                                ? "bg-primary/10 font-medium text-foreground"
                                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                            )}
                          >
                            <FileText
                              className={cn(
                                "size-3.5 shrink-0",
                                active
                                  ? "text-primary"
                                  : "text-muted-foreground/70"
                              )}
                            />
                            <span className="min-w-0 flex-1 truncate">
                              {entry.title}
                            </span>
                            {active ? (
                              <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                  )
                })}
              </nav>
            )}
          </div>
        </Card>

        <Card
          className={cn(
            "animate-fade-up min-h-[540px] gap-0 overflow-hidden py-0 delay-75",
            mobileEditor ? "flex" : "hidden lg:flex"
          )}
        >
          {!selected ? (
            <div className="grid flex-1 place-items-center">
              <EmptyState
                icon={BookOpen}
                title="Select an entry to edit"
                description="Choose a knowledge base entry from the left. Changes take effect on the next reply."
                className="max-w-sm"
              />
            </div>
          ) : (
            <KnowledgeEditor
              key={selected.id}
              entry={selected}
              onSaved={updateKnowledgeEntry}
              onDirtyChange={setDirty}
              onBack={() => setMobileEditor(false)}
            />
          )}
        </Card>
      </div>
    </div>
  )
}

function KnowledgeEditor({
  entry,
  onSaved,
  onDirtyChange,
  onBack,
}: {
  entry: Entry
  onSaved: (entry: Entry) => void
  onDirtyChange: (dirty: boolean) => void
  onBack: () => void
}) {
  const [title, setTitle] = useState(entry.title)
  const [content, setContent] = useState(entry.content)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const dirty = title !== entry.title || content !== entry.content

  useEffect(() => {
    if (!saved) return
    const timeout = window.setTimeout(() => setSaved(false), 2500)
    return () => window.clearTimeout(timeout)
  }, [saved])

  useEffect(() => {
    if (!dirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [dirty])

  function updateTitle(value: string) {
    setTitle(value)
    setSaved(false)
    onDirtyChange(value !== entry.title || content !== entry.content)
  }

  function updateContent(value: string) {
    setContent(value)
    setSaved(false)
    onDirtyChange(title !== entry.title || value !== entry.content)
  }

  async function save() {
    setSaving(true)
    setSaveError(null)
    try {
      const updated = await api<Entry>(`/knowledge-base/${entry.id}`, {
        method: "PUT",
        body: JSON.stringify({ title, content }),
      })
      onSaved(updated)
      setTitle(updated.title)
      setContent(updated.content)
      setSaved(true)
      onDirtyChange(false)
    } catch (reason) {
      setSaveError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b px-5 py-3.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          aria-label="Back to entries"
          className="-ml-2 size-8 shrink-0 lg:hidden"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <span className="rounded-full border bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
          {humanize(entry.section)}
        </span>
        <span className="text-[11px] text-muted-foreground">
          Updated {timeAgo(entry.updated_at)}
        </span>
        <div className="ml-auto flex items-center gap-2">
          {dirty ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
              <span className="size-1.5 rounded-full bg-amber-500" />
              Unsaved changes
            </span>
          ) : saved ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="size-3.5" />
              Saved
            </span>
          ) : null}
        </div>
      </div>

      {saveError ? (
        <ErrorBanner
          message={saveError}
          className="m-4 mb-0"
          onDismiss={() => setSaveError(null)}
        />
      ) : null}

      <CardContent className="flex flex-1 flex-col gap-4 px-5 py-5">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="entry-title"
            className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
          >
            Title
          </label>
          <Input
            id="entry-title"
            value={title}
            onChange={(event) => updateTitle(event.target.value)}
            placeholder="Entry title"
            className="h-10 text-base font-medium"
          />
        </div>

        <div className="flex flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="entry-content"
              className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
            >
              Content
            </label>
            <span className="text-[10px] text-muted-foreground tabular-nums">
              {content.length.toLocaleString()} characters
            </span>
          </div>
          <Textarea
            id="entry-content"
            value={content}
            onChange={(event) => updateContent(event.target.value)}
            placeholder="Write the answer the way a helpful colleague would…"
            className="min-h-[340px] flex-1 resize-y bg-muted/20 px-3.5 py-3 text-sm leading-relaxed"
          />
        </div>
      </CardContent>

      <div className="flex flex-wrap items-center gap-3 border-t bg-muted/20 px-5 py-3">
        <p className="min-w-0 flex-1 text-[11px] text-muted-foreground">
          {dirty
            ? "You have unsaved changes."
            : "This entry is in sync with the AI."}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setTitle(entry.title)
            setContent(entry.content)
            setSaved(false)
            onDirtyChange(false)
          }}
          disabled={!dirty || saving}
          className="h-8"
        >
          Reset
        </Button>
        <Button
          size="sm"
          onClick={save}
          disabled={!dirty || saving}
          className="h-8"
        >
          {saving ? <Loader2 className="animate-spin" /> : <Save />}
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </>
  )
}
