"use client";

import * as React from "react";
import { Baby, HeartPulse, Skull, Wheat } from "lucide-react";
import type { LitterTableData } from "@/app/litters/types";

export function LittersSummaryStats({ filteredRows }: { filteredRows: LitterTableData[] }) {
  const stats = React.useMemo(() => {
    const count = filteredRows.length;
    const totalBornAlive = filteredRows.reduce((s, r) => s + r.kitsBornAlive, 0);
    const totalMortality = filteredRows.reduce((s, r) => s + r.mortalityCount, 0);
    const activeCount = filteredRows.filter((r) => r.status === "active").length;
    const weanedRows = filteredRows.filter((r) => r.status === "weaned" && r.kitsBornAlive > 0);
    const totalWeaned = weanedRows.reduce((sum, row) => sum + (row.kitsWeaned ?? 0), 0);
    const totalBornAliveAtWeaning = weanedRows.reduce((sum, row) => sum + row.kitsBornAlive, 0);
    const avgLitterSize = count > 0 ? totalBornAlive / count : 0;

    return {
      count,
      activeCount,
      weanedCount: weanedRows.length,
      totalBornAlive,
      totalMortality,
      avgLitterSize,
      survivalRate:
        totalBornAliveAtWeaning > 0 ? (totalWeaned / totalBornAliveAtWeaning) * 100 : null,
    };
  }, [filteredRows]);

  return (
    <section
      aria-label="Visible litter summary"
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4 sm:divide-y-0">
        <LedgerMetric
          icon={Baby}
          label="Litters shown"
          value={String(stats.count)}
          note={`${stats.activeCount} nursing · ${stats.weanedCount} weaned`}
        />
        <LedgerMetric
          icon={Wheat}
          label="Kits born alive"
          value={String(stats.totalBornAlive)}
          note={stats.count > 0 ? `${stats.avgLitterSize.toFixed(1)} average per litter` : "No litters in view"}
        />
        <LedgerMetric
          icon={Skull}
          label="Losses after birth"
          value={String(stats.totalMortality)}
          note={`of ${stats.totalBornAlive} born alive`}
          tone={stats.totalMortality > 0 ? "negative" : "neutral"}
        />
        <LedgerMetric
          icon={HeartPulse}
          label="Weaning survival"
          value={stats.survivalRate === null ? "—" : `${stats.survivalRate.toFixed(0)}%`}
          note={
            stats.weanedCount > 0
              ? `from ${stats.weanedCount} weaned ${stats.weanedCount === 1 ? "litter" : "litters"}`
              : "No weaned litters in view"
          }
          tone="positive"
        />
      </div>
    </section>
  );
}

function LedgerMetric({
  icon: Icon,
  label,
  value,
  note,
  tone = "neutral",
}: {
  icon: typeof Baby;
  label: string;
  value: string;
  note: string;
  tone?: "neutral" | "positive" | "negative";
}) {
  const toneClass =
    tone === "negative" ? "text-destructive" : tone === "positive" ? "text-primary" : "text-foreground";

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
  );
}
