"use client"

import { Package, AlertTriangle, Wallet, Gauge } from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CHART_COLORS } from "@/components/dashboard/dashboard-charts"
import { useCurrency } from "@/components/providers/currency-provider"
import type { FeedAnalyticsSummary } from "@/app/feeds/types"

function toTitleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

/**
 * Keep the summary focused on the four metrics that matter most for day-to-day
 * feed operations: catalogue breadth, low-stock risk, inventory value, and
 * current efficiency. The rest of the detailed charts remain below.
 */
export function FeedsSummaryStats({ analytics }: { analytics: FeedAnalyticsSummary }) {
  const { format } = useCurrency()

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <FeedMetric
        icon={Package}
        label="Feed types"
        value={String(analytics.totalFeedTypes)}
        note="In your inventory"
      />
      <FeedMetric
        icon={AlertTriangle}
        label="Needs reordering"
        value={String(analytics.lowStockCount)}
        note={analytics.lowStockCount === 1 ? "Feed type at threshold" : "Feed types at threshold"}
        tone="warning"
      />
      <FeedMetric
        icon={Wallet}
        label="Stock value"
        value={format(analytics.totalStockValue)}
        note="Based on recorded unit costs"
      />
      <FeedMetric
        icon={Gauge}
        label="Pellets per rabbit"
        value={`${analytics.feedEfficiency.pelletsGramsPerRabbitPerDay.toFixed(0)} g`}
        note="Daily average · last 30 days"
      />
    </div>
  )
}

export function FeedsAnalytics({ analytics }: { analytics: FeedAnalyticsSummary }) {
  const { format } = useCurrency()
  const categoryChartData = analytics.consumptionByCategory.map((category) => ({
    label: `${toTitleCase(category.category)} (${category.unit})`,
    total: category.total,
  }))

  return (
    <section aria-labelledby="feed-analytics-heading" className="space-y-4">
      <div className="border-b border-border pb-4">
        <p className="eyebrow">Patterns &amp; spend</p>
        <h2 id="feed-analytics-heading" className="mt-1 font-display text-xl font-semibold tracking-tight">
          Feed trends
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Consumption and costs over time, separate from your day-to-day stock records.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="h-full rounded-2xl border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base">Pellet consumption</CardTitle>
            <CardDescription>Monthly kilograms · last 6 months</CardDescription>
          </CardHeader>
          <CardContent className="h-64 px-0 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.pelletsConsumptionTrend} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} width={40} />
                <Tooltip formatter={(value) => `${value} kg`} />
                <Line type="monotone" dataKey="value" stroke={CHART_COLORS.expense} strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="h-full rounded-2xl border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base">Feed spend</CardTitle>
            <CardDescription>Monthly recorded spend · last 6 months</CardDescription>
          </CardHeader>
          <CardContent className="h-64 px-0 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.feedSpendTrend} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis
                  tickFormatter={(value: number) => format(value, { compact: true })}
                  tick={{ fontSize: 12 }}
                  width={48}
                />
                <Tooltip formatter={(value) => format(Number(value ?? 0))} />
                <Bar dataKey="value" fill={CHART_COLORS.revenue} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {categoryChartData.length > 0 && (
        <Card className="rounded-2xl border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base">Consumption by category</CardTitle>
            <CardDescription>Totals by feed category · last 90 days</CardDescription>
          </CardHeader>
          <CardContent className="h-64 px-0 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-muted" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="label" tick={{ fontSize: 12 }} width={140} />
                <Tooltip />
                <Bar dataKey="total" fill={CHART_COLORS.category} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </section>
  )
}

function FeedMetric({
  icon: Icon,
  label,
  value,
  note,
  tone = "default",
}: {
  icon: typeof Package
  label: string
  value: string
  note: string
  tone?: "default" | "warning"
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="eyebrow">{label}</p>
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${tone === "warning" ? "bg-amber-500/10 text-amber-700 dark:text-amber-400" : "bg-primary/10 text-primary"}`}>
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>
      <div>
        <p className={`mt-3 break-words font-display text-xl font-semibold leading-tight tabular-nums sm:text-2xl ${tone === "warning" ? "text-amber-700 dark:text-amber-400" : "text-foreground"}`}>
          {value}
        </p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{note}</p>
      </div>
    </div>
  )
}
