import { useState } from "react"
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  UserRound,
  Zap,
} from "lucide-react"

import { Brand, BrandMark } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api, logout, saveLogin } from "@/lib/api"

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI drafts, you decide",
    text: "Every reply is grounded in the knowledge base and reviewed before it sends.",
  },
  {
    icon: ShieldCheck,
    title: "Sensitive threads escalate",
    text: "Refunds, angry customers, and edge cases go straight to a person.",
  },
  {
    icon: Zap,
    title: "One calm inbox",
    text: "Tickets, pipeline runs, and knowledge in a single console.",
  },
]

export function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!username || !password) {
      setError("Enter your username and password to continue.")
      return
    }

    setLoading(true)
    setError("")
    saveLogin(username, password)
    try {
      await api("/login")
      onLogin()
    } catch (reason) {
      logout()
      const message = reason instanceof Error ? reason.message : ""
      setError(
        message === "Wrong username or password"
          ? "Wrong username or password. Please try again."
          : "Could not reach the server. Check that the API is running and try again."
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-[1.08fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-[linear-gradient(155deg,#052e2b_0%,#064e3b_52%,#0d6b5c_100%)] p-12 text-white lg:flex xl:p-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.055) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage:
              "radial-gradient(ellipse at 20% 20%, black 10%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(ellipse at 20% 20%, black 10%, transparent 75%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-[420px] rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 size-[360px] rounded-full bg-cyan-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 left-1/2 size-56 -translate-x-1/2 rounded-full bg-amber-300/10 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <BrandMark className="size-10 shadow-lg shadow-black/20" />
          <div className="flex flex-col">
            <span className="text-[15px] leading-tight font-semibold tracking-tight">
              Harbor &amp; Pine
            </span>
            <span className="text-[11px] leading-tight text-emerald-100/60">
              Support console
            </span>
          </div>
        </div>

        <div className="relative max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-emerald-100/80 backdrop-blur">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-70" />
              <span className="relative inline-flex size-1.5 rounded-full bg-emerald-300" />
            </span>
            AI triage is live
          </span>
          <h1 className="mt-6 text-4xl leading-[1.08] font-semibold tracking-tight text-balance xl:text-[44px]">
            Every customer email,{" "}
            <span className="bg-gradient-to-br from-emerald-100 via-teal-100 to-cyan-200 bg-clip-text text-transparent">
              handled with care.
            </span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-emerald-50/70">
            Harbor &amp; Pine's support team gets a single, calm console for
            customer conversations — with an AI that knows when to step back.
          </p>

          <div className="mt-10 flex flex-col gap-4">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="flex items-start gap-3.5">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/10 text-emerald-200 backdrop-blur">
                  <feature.icon className="size-[17px]" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold">{feature.title}</p>
                  <p className="mt-0.5 max-w-sm text-[12px] leading-relaxed text-emerald-50/55">
                    {feature.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-2 text-[11px] text-emerald-100/50">
          <ShieldCheck className="size-3.5" />
          Internal tool · Authorized team members only
        </div>
      </section>

      <section className="relative flex items-center justify-center bg-background p-6 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_oklab,var(--primary)_8%,transparent),transparent_60%)]"
        />
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>

        <div className="animate-fade-up relative w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Brand />
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-xl shadow-primary/5 sm:p-7">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold tracking-tight">
                Welcome back
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Sign in to the Harbor &amp; Pine support console.
              </p>
            </div>

            <form onSubmit={submit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="username" className="text-xs">
                  Username
                </Label>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="username"
                    name="username"
                    autoComplete="username"
                    value={username}
                    onChange={(event) => {
                      setUsername(event.target.value)
                      setError("")
                    }}
                    placeholder="Your username"
                    required
                    className="h-10 bg-muted/30 pl-9"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs">
                    Password
                  </Label>
                  <span className="text-[10px] text-muted-foreground">
                    Set in your environment
                  </span>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setError("")
                    }}
                    placeholder="Your password"
                    required
                    className="h-10 bg-muted/30 pr-10 pl-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                  {error}
                </div>
              ) : null}

              <Button
                type="submit"
                size="lg"
                disabled={loading}
                className="h-10 w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight />
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 flex items-center gap-2 border-t pt-4 text-[11px] text-muted-foreground">
              <ShieldCheck className="size-3.5 shrink-0" />
              Credentials stay in this browser tab for the session.
            </div>
          </div>

          <p className="mt-6 text-center text-[11px] text-muted-foreground">
            Harbor &amp; Pine · Internal support console
          </p>
        </div>
      </section>
    </div>
  )
}
