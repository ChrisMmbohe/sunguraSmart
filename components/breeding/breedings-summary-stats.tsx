"use client";

import * as React from "react";
import { CalendarClock, CheckCircle2, HeartPulse, XCircle } from "lucide-react";
import { BreedingStatus } from "@/types/enums";
import type { BreedingTableData } from "@/app/breeding/types";

export function BreedingsSummaryStats({ breedings }: { breedings: BreedingTableData[] }) {
  const stats = React.useMemo(() => {
    const activeStatuses = [BreedingStatus.PAIRED, BreedingStatus.CONFIRMED_PREGNANT];
    const successfulStatuses = [BreedingStatus.KINDLED, BreedingStatus.WEANED];
    const resolvedStatuses = [...successfulStatuses, BreedingStatus.FAILED, BreedingStatus.ABORTED];
    const paired = breedings.filter((breeding) => breeding.status === BreedingStatus.PAIRED).length;
    const confirmed = breedings.filter((breeding) => breeding.status === BreedingStatus.CONFIRMED_PREGNANT).length;
    const resolved = breedings.filter((breeding) => resolvedStatuses.includes(breeding.status));
    const successful = resolved.filter((breeding) => successfulStatuses.includes(breeding.status)).length;
    const unsuccessful = resolved.filter((breeding) => [BreedingStatus.FAILED, BreedingStatus.ABORTED].includes(breeding.status));
    const dueSoon = breedings.filter((breeding) => activeStatuses.includes(breeding.status) && breeding.isOverdue);

    return {
      shown: breedings.length,
      paired,
      confirmed,
      overdue: dueSoon.length,
      resolved: resolved.length,
      successRate: resolved.length > 0 ? (successful / resolved.length) * 100 : 0,
      successful,
      unsuccessful: unsuccessful.length,
    };
  }, [breedings]);

  return (
    <section
      aria-label="Visible breeding summary"
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4 sm:divide-y-0">
        <LedgerMetric
          icon={HeartPulse}
          label="Pairings shown"
          value={String(stats.shown)}
          note={`${stats.paired} paired · ${stats.confirmed} confirmed pregnant`}
        />
        <LedgerMetric
          icon={CalendarClock}
          label="Overdue"
          value={String(stats.overdue)}
          note={stats.overdue === 1 ? "pairing needs an update" : "pairings need an update"}
          tone={stats.overdue > 0 ? "attention" : "neutral"}
        />
        <LedgerMetric
          icon={CheckCircle2}
          label="Success rate"
          value={stats.resolved > 0 ? `${stats.successRate.toFixed(0)}%` : "—"}
          note={
            stats.resolved > 0
              ? `${stats.successful} successful · ${stats.resolved} resolved`
              : "No resolved pairings yet"
          }
          tone="positive"
        />
        <LedgerMetric
          icon={XCircle}
          label="Unsuccessful"
          value={String(stats.unsuccessful)}
          note="failed or aborted"
          tone={stats.unsuccessful > 0 ? "negative" : "neutral"}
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
  icon: typeof HeartPulse;
  label: string;
  value: string;
  note: string;
  tone?: "neutral" | "positive" | "attention" | "negative";
}) {
  const toneClass =
    tone === "negative"
      ? "text-destructive"
      : tone === "attention"
        ? "text-accent"
        : tone === "positive"
          ? "text-primary"
          : "text-foreground";

  return (
    <div className="flex min-h-24 items-start gap-3 px-4 py-4 sm:px-5">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className={`size-4 ${toneClass}`} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </p>
        <p
          className={`mt-1 font-display text-2xl font-semibold leading-none tabular-nums ${toneClass}`}
        >
          {value}
        </p>
        <p className="mt-2 text-xs leading-4 text-muted-foreground">{note}</p>
      </div>
    </div>
  );
}