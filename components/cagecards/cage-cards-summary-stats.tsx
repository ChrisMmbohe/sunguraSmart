"use client"

import { Home, DoorOpen, Boxes, PercentCircle } from "lucide-react"
import type { CageSummary } from "@/app/cagecards/types"

export function CageCardsSummaryStats({ summary }: { summary: CageSummary }) {
  return (
    <section aria-label="Cage capacity summary" className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4 sm:divide-y-0">
        <LedgerMetric
          icon={Home}
          label="Cages"
          value={String(summary.totalCages)}
          note={`${summary.occupiedCages} occupied`}
        />
        <LedgerMetric
          icon={DoorOpen}
          label="Empty"
          value={String(summary.emptyCages)}
          note="ready for assignment"
          tone={summary.emptyCages > 0 ? "positive" : "neutral"}
        />
        <LedgerMetric
          icon={Boxes}
          label="Free spaces"
          value={String(summary.availableSlots)}
          note={`${summary.occupiedSlots} of ${summary.totalCapacity} in use`}
          tone={summary.availableSlots === 0 && summary.totalCapacity > 0 ? "attention" : "neutral"}
        />
        <LedgerMetric
          icon={PercentCircle}
          label="Occupancy"
          value={`${summary.occupancyPct.toFixed(0)}%`}
          note={`${summary.occupiedSlots}/${summary.totalCapacity} spaces`}
        />
      </div>
    </section>
  )
}

function LedgerMetric({
  icon: Icon,
  label,
  value,
  note,
  tone = "neutral",
}: {
  icon: typeof Home
  label: string
  value: string
  note: string
  tone?: "neutral" | "positive" | "attention"
}) {
  const toneClass =
    tone === "positive" ? "text-primary" : tone === "attention" ? "text-accent" : "text-foreground"

  return (
    <div className="flex min-h-24 items-start gap-3 px-4 py-4 sm:px-5">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className={`size-4 ${toneClass}`} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        <p className={`mt-1 font-display text-2xl font-semibold leading-none tabular-nums ${toneClass}`}>
          {value}
        </p>
        <p className="mt-2 text-xs leading-4 text-muted-foreground">{note}</p>
      </div>
    </div>
  )
}
