import { cn } from "@/lib/utils"

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn("size-9", className)}
      fill="none"
    >
      <defs>
        <linearGradient
          id="hp-mark"
          x1="8"
          y1="6"
          x2="56"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#14b8a6" />
          <stop offset="0.55" stopColor="#0d9488" />
          <stop offset="1" stopColor="#065f46" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#hp-mark)" />
      <path d="M32 12.5 45.5 40h-9.5v9.5h-8V40h-9.5L32 12.5Z" fill="#ecfdf5" />
      <path
        d="M32 21.5v28"
        stroke="#0f766e"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M17.5 45.5h29"
        stroke="#67e8f9"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".9"
      />
    </svg>
  )
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <BrandMark className={compact ? "size-8" : "size-9"} />
      <div className="flex flex-col">
        <span className="text-[15px] leading-tight font-semibold tracking-tight">
          Harbor &amp; Pine
        </span>
        <span className="text-[11px] leading-tight font-medium tracking-wide text-muted-foreground">
          Support console
        </span>
      </div>
    </div>
  )
}
