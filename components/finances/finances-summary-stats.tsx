"use client"

import { TrendingUp, TrendingDown, Wallet, Percent, Receipt } from "lucide-react"
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CHART_COLORS, RevenueExpenseChart } from "@/components/dashboard/dashboard-charts"
import { useCurrency } from "@/components/providers/currency-provider"
import type { FinanceAnalyticsSummary } from "@/app/finances/types"

const PIE_CHART_COLORS = [
  CHART_COLORS.revenue,
  CHART_COLORS.expense,
  CHART_COLORS.category,
  CHART_COLORS.warning,
  CHART_COLORS.net,
]

function toTitleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

export function FinancesSummaryStats({ analytics }: { analytics: FinanceAnalyticsSummary }) {
  const { format } = useCurrency()
  const profitTone = analytics.netProfit >= 0 ? "positive" : "negative"

  return (
    <section
      aria-label="Farm finances summary"
      className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3 xl:grid-cols-5 [&>div:last-child]:col-span-2 sm:[&>div:last-child]:col-span-1"
    >
      <LedgerMetric
        icon={TrendingUp}
        label="Total revenue"
        value={format(analytics.totalRevenue)}
        note="all-time sales"
        tone="positive"
      />
      <LedgerMetric
        icon={TrendingDown}
        label="Total expenses"
        value={format(analytics.totalExpenses)}
        note="all-time costs"
        tone="negative"
      />
      <LedgerMetric
        icon={Wallet}
        label="Net profit"
        value={format(analytics.netProfit)}
        note="revenue less expenses"
        tone={profitTone}
      />
      <LedgerMetric
        icon={Percent}
        label="Profit margin"
        value={`${analytics.profitMarginPct}%`}
        note="of all-time revenue"
        tone={profitTone}
      />
      <LedgerMetric
        icon={Receipt}
        label="Transactions this month"
        value={String(analytics.transactionCountThisMonth)}
        note="month to date"
      />
    </section>
  )
}

export function FinancesAnalytics({ analytics }: { analytics: FinanceAnalyticsSummary }) {
  const { format } = useCurrency()
  const itemTypeChartData = analytics.revenueByItemType
    .filter((r) => r.total > 0)
    .map((r) => ({ name: toTitleCase(r.itemType), value: r.total }))
  const categoryChartData = analytics.expensesByCategory
    .filter((c) => c.total > 0)
    .map((c) => ({ category: toTitleCase(c.category), total: c.total }))
    .sort((a, b) => b.total - a.total)

  return (
    <section aria-label="Financial insights" className="grid min-w-0 gap-4">
      <div>
        <p className="eyebrow">Over time</p>
        <h2 className="mt-1 font-display text-xl font-semibold tracking-tight">Financial insights</h2>
      </div>
      <Card className="min-w-0 overflow-hidden rounded-2xl border-border shadow-none">
        <CardHeader className="gap-1 pb-1">
          <CardTitle className="font-display text-lg font-semibold">Revenue &amp; expenses</CardTitle>
          <CardDescription>Monthly movement over the last six months</CardDescription>
        </CardHeader>
        <CardContent className="min-w-0 px-3 pb-4 pt-3 sm:px-6">
          <RevenueExpenseChart data={analytics.monthlyTrend} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {itemTypeChartData.length > 0 && (
          <Card className="min-w-0 overflow-hidden rounded-2xl border-border shadow-none">
            <CardHeader className="gap-1 pb-1">
              <CardTitle className="font-display text-base font-semibold">Sales mix</CardTitle>
              <CardDescription>Revenue by item type · last 12 months</CardDescription>
            </CardHeader>
            <CardContent className="h-64 min-w-0 px-2 pb-4 pt-2 sm:px-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={itemTypeChartData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78}>
                    {itemTypeChartData.map((entry, i) => (
                      <Cell key={entry.name} fill={PIE_CHART_COLORS[i % PIE_CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => format(Number(value ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {categoryChartData.length > 0 && (
          <Card className="min-w-0 overflow-hidden rounded-2xl border-border shadow-none">
            <CardHeader className="gap-1 pb-1">
              <CardTitle className="font-display text-base font-semibold">Where costs go</CardTitle>
              <CardDescription>Expenses by category · last 12 months</CardDescription>
            </CardHeader>
            <CardContent className="h-64 min-w-0 px-2 pb-4 pt-2 sm:px-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
                  <XAxis dataKey="category" tick={{ fontSize: 12 }} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis
                    tickFormatter={(v: number) => format(v, { compact: true })}
                    tick={{ fontSize: 12 }}
                    width={48}
                  />
                  <Tooltip formatter={(value) => format(Number(value ?? 0))} />
                  <Bar dataKey="total" fill={CHART_COLORS.expense} radius={[5, 5, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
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
  icon: typeof TrendingUp
  label: string
  value: string
  note: string
  tone?: "neutral" | "positive" | "negative"
}) {
  const toneClass =
    tone === "negative"
      ? "text-destructive"
      : tone === "positive"
        ? "text-primary"
        : "text-foreground"

  return (
    <div className="flex min-h-28 min-w-0 items-start gap-3 bg-card px-3 py-4 sm:px-4">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className={`size-4 ${toneClass}`} />
      </div>
      <div className="min-w-0">
        <p className="text-[0.6875rem] font-medium uppercase leading-4 tracking-[0.1em] text-muted-foreground sm:text-xs">
          {label}
        </p>
        <p className={`mt-1 break-words font-display text-xl font-semibold leading-tight tabular-nums sm:text-2xl ${toneClass}`}>
          {value}
        </p>
        <p className="mt-1.5 text-xs leading-4 text-muted-foreground">{note}</p>
      </div>
    </div>
  )
}
