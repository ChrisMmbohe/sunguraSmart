"use client"

import type { ElementType } from "react"
import {
  AlertTriangle,
  Stethoscope,
  ShieldAlert,
  Wallet,
  Syringe,
  Scissors,
  Pill,
  HeartPulse,
  Sparkles,
} from "lucide-react"
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Tile } from "@/components/shared/tile"
import { CHART_COLORS } from "@/components/dashboard/dashboard-charts"
import type { HealthAnalyticsSummary } from "@/app/health/types"

function toTitleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

const OUTCOME_COLORS: Record<string, string> = {
  ongoing: CHART_COLORS.warning,
  recovered: CHART_COLORS.success,
  deceased: CHART_COLORS.neutral,
  chronic: CHART_COLORS.expense,
}

// Keyword lookup so each record type gets a distinct, semantically-relevant icon
// without needing the raw enum values wired in explicitly.
const TYPE_ICON_KEYWORDS: [string, ElementType][] = [
  ["vaccin", Syringe],
  ["quarantine", ShieldAlert],
  ["injury", Scissors],
  ["wound", Scissors],
  ["treatment", Pill],
  ["medic", Pill],
  ["deworm", Pill],
  ["checkup", HeartPulse],
  ["illness", Stethoscope],
  ["sick", Stethoscope],
]

function iconForType(type: string): ElementType {
  const key = type.toLowerCase()
  const match = TYPE_ICON_KEYWORDS.find(([keyword]) => key.includes(keyword))
  return match ? match[1] : Sparkles
}

// Short, plain-language context for what a record type actually covers —
// shown on hover so the bar isn't just a bare number.
const TYPE_DESCRIPTIONS: [string, string][] = [
  ["vaccin", "Routine immunizations and booster shots to keep the herd protected."],
  ["quarantine", "Isolation periods logged to contain a suspected or confirmed illness."],
  ["injury", "Cuts, fractures, or physical trauma requiring treatment."],
  ["wound", "Cuts, fractures, or physical trauma requiring treatment."],
  ["treatment", "Active treatment courses for a diagnosed condition."],
  ["medic", "Active treatment courses for a diagnosed condition."],
  ["deworm", "Scheduled parasite prevention and deworming doses."],
  ["checkup", "Routine wellness checks with no specific complaint."],
  ["illness", "Sickness cases being monitored or treated."],
  ["sick", "Sickness cases being monitored or treated."],
]

function descriptionForType(type: string): string {
  const key = type.toLowerCase()
  const match = TYPE_DESCRIPTIONS.find(([keyword]) => key.includes(keyword))
  return match ? match[1] : "Health records logged under this category."
}

export function HealthSummaryStats({ analytics }: { analytics: HealthAnalyticsSummary }) {
  const typeChartData = analytics.byType
    .filter((t) => t.count > 0)
    .map((t) => ({ type: toTitleCase(t.type), count: t.count }))
    .sort((a, b) => b.count - a.count)

  const maxTypeCount = typeChartData.length > 0 ? Math.max(...typeChartData.map((t) => t.count)) : 0
  const totalTypeCount = typeChartData.reduce((sum, t) => sum + t.count, 0)

  const outcomeChartData = analytics.outcomeBreakdown
    .filter((o) => o.count > 0)
    .map((o) => ({ name: toTitleCase(o.outcome), value: o.count, key: o.outcome }))

  return (
    <TooltipProvider delayDuration={200}>
      <div className="grid gap-5">
        <section aria-labelledby="health-snapshot-title">
          <header className="mb-3">
            <p className="eyebrow">Health snapshot</p>
            <h2
              id="health-snapshot-title"
              className="mt-1 font-display text-xl font-semibold tracking-tight text-foreground"
            >
              Care at a glance
            </h2>
          </header>
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
            <Tile
              icon={Stethoscope}
              label="Currently sick"
              value={String(analytics.currentlySick)}
              iconClassName="text-red-600"
              valueClassName="text-red-600"
              accentClassName="bg-red-500"
              caption={
                analytics.currentlyRecovering > 0
                  ? `${analytics.currentlyRecovering} recovering`
                  : undefined
              }
            />
            <Tile
              icon={ShieldAlert}
              label="Quarantined"
              value={String(analytics.currentlyQuarantined)}
              iconClassName="text-orange-600"
              valueClassName="text-orange-600"
              accentClassName="bg-orange-500"
            />
            <Tile
              icon={AlertTriangle}
              label="Overdue follow-ups"
              value={String(analytics.overdueFollowUps)}
              iconClassName="text-amber-600"
              valueClassName="text-amber-600"
              accentClassName="bg-amber-500"
              caption={
                analytics.overdueFollowUps === 0
                  ? "Nothing overdue"
                  : analytics.dueThisWeekFollowUps > 0
                    ? `${analytics.dueThisWeekFollowUps} more due this week`
                    : undefined
              }
            />
            <Tile
              icon={Wallet}
              label="Vet cost this month"
              value={analytics.costThisMonth.toLocaleString()}
              iconClassName="text-violet-600"
              valueClassName="text-violet-600"
              accentClassName="bg-violet-500"
              caption={`${analytics.recordsThisMonth} record${analytics.recordsThisMonth === 1 ? "" : "s"}`}
            />
          </div>
        </section>

        {(typeChartData.length > 0 || outcomeChartData.length > 0) && (
          <section aria-labelledby="health-patterns-title">
            <header className="mb-3">
              <p className="eyebrow">Over the last 12 months</p>
              <h2
                id="health-patterns-title"
                className="mt-1 font-display text-xl font-semibold tracking-tight text-foreground"
              >
                Care patterns
              </h2>
            </header>
            <div className="grid gap-4 lg:grid-cols-3">
              {typeChartData.length > 0 && (
                <Card
                  className={`rounded-2xl border-border/70 shadow-sm ${
                    outcomeChartData.length > 0 ? "lg:col-span-2" : "lg:col-span-3"
                  }`}
                >
                  <CardHeader className="pb-3">
                    <CardTitle className="font-display text-base font-semibold tracking-tight">
                      Records by type
                    </CardTitle>
                    <CardDescription>Ranked by volume</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 pb-5">
                    {typeChartData.map((t) => {
                      const Icon = iconForType(t.type)
                      const barPct = maxTypeCount > 0 ? Math.round((t.count / maxTypeCount) * 100) : 0
                      const share = totalTypeCount > 0 ? Math.round((t.count / totalTypeCount) * 100) : 0
                      return (
                        <Tooltip key={t.type}>
                          <TooltipTrigger asChild>
                            <div className="flex cursor-default items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
                                <Icon className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="mb-1 flex items-baseline justify-between gap-2">
                                  <span className="truncate text-sm font-medium">{t.type}</span>
                                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                                    {t.count} <span className="text-muted-foreground/60">/ {share}%</span>
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                  <div
                                    className="h-full rounded-full bg-primary transition-all duration-500"
                                    style={{ width: `${barPct}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-64 text-xs">
                            <span className="font-medium">
                              {t.type}: {t.count} record{t.count === 1 ? "" : "s"} ({share}% of all types)
                            </span>
                            <br />
                            {descriptionForType(t.type)}
                          </TooltipContent>
                        </Tooltip>
                      )
                    })}
                  </CardContent>
                </Card>
              )}

              {outcomeChartData.length > 0 && (
                <Card
                  className={`rounded-2xl border-border/70 shadow-sm ${
                    typeChartData.length === 0 ? "lg:col-span-3" : ""
                  }`}
                >
                  <CardHeader className="pb-1">
                    <CardTitle className="font-display text-base font-semibold tracking-tight">
                      Case outcomes
                    </CardTitle>
                    <CardDescription>Resolved and ongoing records</CardDescription>
                  </CardHeader>
                  <CardContent className="h-64 pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={outcomeChartData} dataKey="value" nameKey="name" innerRadius={44} outerRadius={72}>
                          {outcomeChartData.map((entry) => (
                            <Cell key={entry.key} fill={OUTCOME_COLORS[entry.key] ?? "#94a3b8"} />
                          ))}
                        </Pie>
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <RechartsTooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
            </div>
          </section>
        )}

        {analytics.topDiseases.length > 0 && (
          <Card className="rounded-2xl border-border/70 shadow-sm">
            <CardHeader className="pb-3">
              <p className="eyebrow">All-time</p>
              <CardTitle className="font-display text-base font-semibold tracking-tight">
                Common diagnoses
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 pb-5 sm:grid-cols-2 lg:grid-cols-3">
              {analytics.topDiseases.map((d) => (
                <div
                  key={d.diseaseId}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border/70 bg-background px-3 py-2.5"
                >
                  <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                    {d.isContagious && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-500" />}
                    <span className="truncate">{d.name}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                    {d.count} cases
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </TooltipProvider>
  )
}
