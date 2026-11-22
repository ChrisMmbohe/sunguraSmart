"use client"

import { AlertTriangle, CalendarClock, Percent, ListTodo } from "lucide-react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { CHART_COLORS } from "@/components/dashboard/dashboard-charts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import type { ScheduleAnalyticsSummary } from "@/app/schedule/types"

const STATUS_COLORS = {
  pending: CHART_COLORS.net,
  completed: CHART_COLORS.success,
  missed: CHART_COLORS.expense,
  cancelled: CHART_COLORS.neutral,
}

function toTitleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

type ByTypeRow = ScheduleAnalyticsSummary["byType"][number]
type ChartRow = ByTypeRow & { total: number; label: string }

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: ChartRow }[] }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <div className="mb-2 flex items-center justify-between gap-6 font-medium text-popover-foreground">
        <span>{row.label}</span>
        <span className="tabular-nums">{row.total} total</span>
      </div>
      <div className="space-y-1 text-muted-foreground">
        {(
          [
            ["Pending", row.pending, STATUS_COLORS.pending],
            ["Completed", row.completed, STATUS_COLORS.completed],
            ["Missed", row.missed, STATUS_COLORS.missed],
            ["Cancelled", row.cancelled, STATUS_COLORS.cancelled],
          ] as const
        ).map(([label, count, color]) => (
          <div key={label} className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-sm" style={{ backgroundColor: color }} />
              {label}
            </span>
            <span className="tabular-nums">{count}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ScheduleSummaryStats({ analytics }: { analytics: ScheduleAnalyticsSummary }) {
  const rows: ChartRow[] = analytics.byType
    .map((t) => {
      const total = t.pending + t.completed + t.missed + t.cancelled
      return {
        ...t,
        total,
        label: toTitleCase(t.type),
      }
    })
    .filter((t) => t.total > 0)
    .sort((a, b) => b.pending - a.pending || b.total - a.total)

  return (
    <div className="grid gap-6">
      <section
        aria-label="Schedule summary"
        className="overflow-hidden rounded-2xl border border-border bg-card"
      >
        <div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4 sm:divide-y-0">
          <LedgerMetric
            icon={ListTodo}
            label="Pending tasks"
            value={String(analytics.totalPending)}
            note="Still to complete"
          />
          <LedgerMetric
            icon={AlertTriangle}
            label="Overdue"
            value={String(analytics.overdueCount)}
            note={analytics.overdueCount === 0 ? "Nothing overdue" : "Needs attention"}
            tone={analytics.overdueCount > 0 ? "negative" : "neutral"}
          />
          <LedgerMetric
            icon={CalendarClock}
            label="Due this week"
            value={String(analytics.dueThisWeekCount)}
            note={`${analytics.dueTodayCount} due today`}
            tone={analytics.dueThisWeekCount > 0 ? "attention" : "neutral"}
          />
          <LedgerMetric
            icon={Percent}
            label="Completion rate"
            value={analytics.completionRatePct === null ? "—" : `${analytics.completionRatePct}%`}
            note={analytics.completionRatePct === null ? "No history yet" : "Trailing 90 days"}
            tone="positive"
          />
        </div>
      </section>

      {rows.length > 0 && (
        <Card className="rounded-2xl border-border shadow-sm">
          <CardHeader className="pb-1">
            <p className="eyebrow">Workload mix</p>
            <CardTitle className="font-display text-lg">Tasks by type and status</CardTitle>
            <CardDescription>
              Compare open work with completed and missed tasks for each category.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2" style={{ height: Math.max(208, rows.length * 48) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rows}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 0, bottom: 0 }}
                barCategoryGap="30%"
              >
                <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={112}
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="pending" name="Pending" stackId="tasks" fill={STATUS_COLORS.pending} />
                <Bar dataKey="completed" name="Completed" stackId="tasks" fill={STATUS_COLORS.completed} />
                <Bar dataKey="missed" name="Missed" stackId="tasks" fill={STATUS_COLORS.missed} />
                <Bar dataKey="cancelled" name="Cancelled" stackId="tasks" fill={STATUS_COLORS.cancelled} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-6 py-3 text-xs text-muted-foreground">
            {(
              [
                ["Pending", STATUS_COLORS.pending],
                ["Completed", STATUS_COLORS.completed],
                ["Missed", STATUS_COLORS.missed],
                ["Cancelled", STATUS_COLORS.cancelled],
              ] as const
            ).map(([label, color]) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className="size-2 rounded-sm" style={{ backgroundColor: color }} />
                {label}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

function LedgerMetric({
  icon: Icon,
  label,
  value,
  note,
  tone = "neutral",
}: {
  icon: typeof ListTodo
  label: string
  value: string
  note: string
  tone?: "neutral" | "negative" | "attention" | "positive"
}) {
  const toneClass =
    tone === "negative"
      ? "text-destructive"
      : tone === "attention"
        ? "text-accent"
        : tone === "positive"
          ? "text-primary"
          : "text-foreground"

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
