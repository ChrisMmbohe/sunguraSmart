"use client"

import * as React from "react"
import { Rabbit as RabbitIcon, Scale, AlertTriangle, Home } from "lucide-react"
import { RabbitStatus, HealthStatus } from "@/types/enums"
import type { RabbitTableData } from "@/app/rabbits/types"

/**
 * Computed entirely from whatever rows are currently visible in the table
 * (post search + facet filters), so this reflects "the does under 6 months"
 * just as accurately as "the whole herd" — no separate query needed.
 *
 * Reduced to the four metrics that matter most to a space- and
 * health-constrained urban rabbitry: what's here right now, who needs
 * attention (disease spreads fast at high density), where cage space is
 * being wasted or missing, and average market weight. Breed ratio and
 * average age are useful but non-urgent demographic info, so they were
 * dropped in favor of keeping this row scannable at a glance.
 *
 * The summary is presented as a compact ledger strip rather than a row of
 * repeated dashboard cards. This keeps it closely tied to the table below.
 */
export function RabbitsSummaryStats({ rabbits }: { rabbits: RabbitTableData[] }) {
  const stats = React.useMemo(() => {
    const total = rabbits.length
    const active = rabbits.filter((r) => r.status === RabbitStatus.ACTIVE).length

    const weighed = rabbits.filter((r) => r.currentWeightKg !== undefined)
    const avgWeight = weighed.length
      ? weighed.reduce((sum, r) => sum + (r.currentWeightKg ?? 0), 0) / weighed.length
      : null

    const needsAttention = rabbits.filter((r) =>
      [HealthStatus.SICK, HealthStatus.RECOVERING, HealthStatus.QUARANTINED].includes(r.healthStatus)
    ).length

    const unassigned = rabbits.filter((r) => !r.cageId && r.status === RabbitStatus.ACTIVE).length

    return { total, active, avgWeight, needsAttention, unassigned }
  }, [rabbits])

  return (
    <section aria-label="Visible rabbit summary" className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4 sm:divide-y-0">
        <LedgerMetric
          icon={RabbitIcon}
          label="Shown"
          value={String(stats.total)}
          note={`${stats.active} active`}
        />
        <LedgerMetric
          icon={AlertTriangle}
          label="Needs attention"
          value={String(stats.needsAttention)}
          note="health follow-up"
          tone="negative"
        />
        <LedgerMetric
          icon={Home}
          label="Unassigned"
          value={String(stats.unassigned)}
          note="active without cage"
          tone={stats.unassigned > 0 ? "attention" : "neutral"}
        />
        <LedgerMetric
          icon={Scale}
          label="Average weight"
          value={stats.avgWeight !== null ? `${stats.avgWeight.toFixed(2)} kg` : "—"}
          note="from recorded weights"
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
  icon: typeof RabbitIcon
  label: string
  value: string
  note: string
  tone?: "neutral" | "negative" | "attention"
}) {
  const toneClass =
    tone === "negative"
      ? "text-destructive"
      : tone === "attention"
        ? "text-accent"
        : "text-primary"

  return (
    <div className="flex min-h-24 items-start gap-3 px-4 py-4 sm:px-5">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className={`size-4 ${toneClass}`} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        <p className={`mt-1 font-display text-2xl font-semibold leading-none tabular-nums ${toneClass}`}>{value}</p>
        <p className="mt-2 text-xs leading-4 text-muted-foreground">{note}</p>
      </div>
    </div>
  )
}
