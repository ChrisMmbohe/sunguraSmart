import type { CSSProperties } from "react"
import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PopulationByBreedChart, RevenueExpenseChart } from "@/components/dashboard/dashboard-charts"
import { Breed, Cage, Expense, FeedType, HealthRecord, Litter, Rabbit, Sale } from "@/database"
import { auth } from "@clerk/nextjs/server"
import { dbConnect } from "@/database"
import {
  AlertTriangle,
  ArrowUpRight,
  Baby,
  CalendarDays,
  CheckCircle2,
  DollarSign,
  Rabbit as RabbitIcon,
  Warehouse,
  Wheat,
} from "lucide-react"

const currency = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  maximumFractionDigits: 0,
})

const monthLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function buildTrend(
  revenue: { year: number; month: number; total: number }[],
  expenses: { year: number; month: number; total: number }[]
) {
  const revenueMap = new Map(revenue.map((item) => [`${item.year}-${item.month}`, item.total]))
  const expenseMap = new Map(expenses.map((item) => [`${item.year}-${item.month}`, item.total]))
  const cursor = new Date()
  cursor.setDate(1)

  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(cursor)
    date.setMonth(cursor.getMonth() - (5 - index))
    const key = `${date.getFullYear()}-${date.getMonth() + 1}`
    return {
      month: monthLabels[date.getMonth()],
      revenue: revenueMap.get(key) ?? 0,
      expenses: expenseMap.get(key) ?? 0,
    }
  })
}

interface ReportData {
  population: { total: number; active: number; byBreed: { name: string; count: number }[] }
  finance: { revenue: number; expenses: number; profit: number; margin: number; trend: { month: string; revenue: number; expenses: number }[] }
  breeding: { activeLitters: number; kitsBorn: number; averageLitter: number; survival: number }
  cages: { occupiedSlots: number; totalCapacity: number; availableSlots: number; occupancyPct: number }
  healthAlerts: number
  lowStock: { name: string; stockOnHand: number; unit: string }[]
  expenseCategories: { category: string; total: number }[]
}

const emptyReport: ReportData = {
  population: { total: 0, active: 0, byBreed: [] },
  finance: { revenue: 0, expenses: 0, profit: 0, margin: 0, trend: buildTrend([], []) },
  breeding: { activeLitters: 0, kitsBorn: 0, averageLitter: 0, survival: 0 },
  cages: { occupiedSlots: 0, totalCapacity: 0, availableSlots: 0, occupancyPct: 0 },
  healthAlerts: 0,
  lowStock: [],
  expenseCategories: [],
}

async function getReportData(userId: string): Promise<ReportData> {
  await dbConnect()
  const days30Ago = new Date(Date.now() - 30 * 86_400_000)
  const [population, breeds, finances, litterAnalytics, cages, healthAlerts, lowStock, categories, revenueTrend, expenseTrend] = await Promise.all([
    Rabbit.getPopulationStats(userId),
    Breed.find({ userId }).select("name").lean(),
    Expense.getNetProfitReport(userId),
    Litter.getLitterAnalytics(userId),
    Cage.getOccupancyStats(userId),
    HealthRecord.countDocuments({ userId, date: { $gte: days30Ago }, outcome: { $in: ["sick", "deceased"] } }),
    FeedType.lowStock(userId),
    Expense.expensesByCategory(userId),
    Sale.monthlyRevenueTrend(userId, 6),
    Expense.monthlyExpenseTrend(userId, 6),
  ])
  const breedNames = new Map(breeds.map((breed) => [String(breed._id), breed.name]))
  return {
    population: {
      total: population.total,
      active: population.byStatus.find((item) => item.status === "active")?.count ?? 0,
      byBreed: population.byBreed.map((item) => ({ name: breedNames.get(String(item.breedId)) ?? "Unknown", count: item.count })).sort((a, b) => b.count - a.count),
    },
    finance: {
      revenue: finances.totalRevenue,
      expenses: finances.totalExpenses,
      profit: finances.netProfit,
      margin: finances.profitMarginPct,
      trend: buildTrend(revenueTrend, expenseTrend),
    },
    breeding: { activeLitters: litterAnalytics.activeLitters, kitsBorn: litterAnalytics.kitsBornThisMonth, averageLitter: litterAnalytics.avgLitterSize, survival: litterAnalytics.avgWeaningSurvivalRate * 100 },
    cages,
    healthAlerts,
    lowStock: lowStock.map((item) => ({ name: item.name, stockOnHand: item.stockOnHand, unit: item.unit })),
    expenseCategories: categories.sort((a, b) => b.total - a.total).map((item) => ({ category: String(item.category).replace(/_/g, " "), total: item.total })),
  }
}

export default async function Page() {
  const { userId } = await auth()
  const report = userId ? await getReportData(userId) : emptyReport
  const occupancyLabel = `${report.cages.occupiedSlots}/${report.cages.totalCapacity}`
  const reportDate = new Intl.DateTimeFormat("en-KE", { dateStyle: "long" }).format(new Date())
  const topExpense = Math.max(...report.expenseCategories.slice(0, 5).map((item) => item.total), 0)

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 60)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as CSSProperties
      }
    >
      <AppSidebar />
      <SidebarInset>
        <SiteHeader />
        <main className="mx-auto flex min-w-0 w-full max-w-[1600px] flex-1 flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
          <header className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" />
                Farm intelligence
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                Operations report
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                Production, cash flow, and capacity — brought together for your next farm review.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              <p className="eyebrow flex items-center gap-1.5">
                <CalendarDays className="size-3.5" />
                Report date
              </p>
              <p className="text-sm font-medium text-foreground">{reportDate}</p>
              <Link
                href="/dashboard"
                className="group inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-primary"
              >
                Farm overview
                <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>
          </header>

          <section aria-labelledby="report-snapshot-heading" className="space-y-4">
            <div>
              <p className="eyebrow">At a glance</p>
              <h2 id="report-snapshot-heading" className="mt-1 font-display text-xl font-semibold tracking-tight">
                Farm snapshot
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3 2xl:grid-cols-6">
              <ReportMetric
                label="Active rabbits"
                value={String(report.population.active)}
                note={`${report.population.total} total tracked`}
                icon={RabbitIcon}
              />
              <ReportMetric
                label="Net profit"
                value={currency.format(report.finance.profit)}
                note={`${report.finance.margin.toFixed(0)}% margin`}
                icon={DollarSign}
                tone={report.finance.profit < 0 ? "negative" : "positive"}
              />
              <ReportMetric
                label="Active litters"
                value={String(report.breeding.activeLitters)}
                note={`${report.breeding.kitsBorn} kits born this month`}
                icon={Baby}
                tone="positive"
              />
              <ReportMetric
                label="Feed alerts"
                value={String(report.lowStock.length)}
                note={report.lowStock.length ? "items need replenishing" : "stock levels healthy"}
                icon={Wheat}
                tone={report.lowStock.length ? "attention" : "positive"}
              />
              <ReportMetric
                label="Health alerts"
                value={String(report.healthAlerts)}
                note="sick or deceased records · 30 days"
                icon={AlertTriangle}
                tone={report.healthAlerts ? "negative" : "positive"}
              />
              <ReportMetric
                label="Cage capacity"
                value={occupancyLabel}
                note={`${report.cages.occupancyPct.toFixed(0)}% occupied`}
                icon={Warehouse}
              />
            </div>
          </section>

          <section aria-labelledby="report-trends-heading" className="space-y-4">
            <header>
              <p className="eyebrow">Financials &amp; herd</p>
              <h2 id="report-trends-heading" className="mt-1 font-display text-xl font-semibold tracking-tight">
                Trends and composition
              </h2>
            </header>
            <div className="grid min-w-0 gap-4 xl:grid-cols-5">
              <Card className="min-w-0 xl:col-span-3">
                <CardHeader>
                  <CardTitle className="font-display text-lg">Cash flow trend</CardTitle>
                  <CardDescription>Revenue and expenses across the last six months</CardDescription>
                </CardHeader>
                <CardContent>
                  <RevenueExpenseChart data={report.finance.trend} />
                </CardContent>
              </Card>
              <Card className="min-w-0 xl:col-span-2">
                <CardHeader>
                  <CardTitle className="font-display text-lg">Rabbit population</CardTitle>
                  <CardDescription>
                    {report.population.total} {report.population.total === 1 ? "rabbit" : "rabbits"} across all breeds
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <PopulationByBreedChart data={report.population.byBreed} />
                </CardContent>
              </Card>
            </div>
          </section>

          <section aria-labelledby="report-performance-heading" className="space-y-4">
            <header>
              <p className="eyebrow">Production &amp; costs</p>
              <h2 id="report-performance-heading" className="mt-1 font-display text-xl font-semibold tracking-tight">
                How the farm is performing
              </h2>
            </header>
            <div className="grid min-w-0 gap-4 lg:grid-cols-2">
              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle className="font-display text-lg">Production snapshot</CardTitle>
                  <CardDescription>Breeding outcomes and current housing capacity</CardDescription>
                </CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border">
                    <SnapshotMetric label="Average litter size" value={report.breeding.averageLitter.toFixed(1)} note="kits born alive" />
                    <SnapshotMetric label="Weaning survival" value={`${report.breeding.survival.toFixed(0)}%`} note="of recorded weaned kits" />
                    <SnapshotMetric label="Available spaces" value={String(report.cages.availableSlots)} note="cage slots remaining" />
                    <SnapshotMetric label="Gross revenue" value={currency.format(report.finance.revenue)} note="all recorded sales" />
                  </dl>
                </CardContent>
              </Card>
              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle className="font-display text-lg">Expense breakdown</CardTitle>
                  <CardDescription>Largest recorded cost categories</CardDescription>
                </CardHeader>
                <CardContent>
                  {report.expenseCategories.length === 0 ? (
                    <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-5 text-center">
                      <DollarSign className="size-5 text-muted-foreground" />
                      <p className="mt-2 text-sm font-medium text-foreground">No expenses recorded yet</p>
                      <p className="mt-1 text-xs text-muted-foreground">Recorded costs will appear here by category.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {report.expenseCategories.slice(0, 5).map((item) => {
                        const barWidth = topExpense > 0 ? Math.max((item.total / topExpense) * 100, 4) : 0
                        return (
                          <div key={item.category} className="space-y-2">
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="truncate text-sm font-medium capitalize">{item.category}</span>
                              <span className="shrink-0 font-mono text-sm font-medium tabular-nums">
                                {currency.format(item.total)}
                              </span>
                            </div>
                            <div
                              role="meter"
                              aria-label={`${item.category} expense relative to largest category`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={Math.round(barWidth)}
                              className="h-1.5 overflow-hidden rounded-full bg-muted"
                            >
                              <div className="h-full rounded-full bg-accent" style={{ width: `${barWidth}%` }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </section>

          <section aria-labelledby="report-stock-heading" className="space-y-4">
            <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Supply check</p>
                <h2 id="report-stock-heading" className="mt-1 font-display text-xl font-semibold tracking-tight">
                  Feed inventory watch
                </h2>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">
                  Items at or below their reorder threshold.
                </p>
              </div>
              <Link
                href="/feeds"
                className="group inline-flex items-center gap-1 self-start font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-primary sm:self-auto"
              >
                Open feed records
                <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </header>
            <Card className="min-w-0">
              <CardContent className="pt-6">
                {report.lowStock.length === 0 ? (
                  <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <CheckCircle2 className="size-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Stock levels are healthy</p>
                      <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                        No feed items are at or below their reorder threshold.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-x-8 sm:grid-cols-2">
                    {report.lowStock.map((item) => (
                      <div
                        key={item.name}
                        className="flex min-w-0 items-center justify-between gap-3 border-b border-border py-3 first:pt-0 sm:[&:nth-child(-n+2)]:pt-0"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                            <Wheat className="size-4" />
                          </div>
                          <span className="truncate text-sm font-medium">{item.name}</span>
                        </div>
                        <span className="shrink-0 font-mono text-sm font-medium tabular-nums text-accent">
                          {item.stockOnHand} {item.unit} left
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

function ReportMetric({
  label,
  value,
  note,
  icon: Icon,
  tone = "neutral",
}: {
  label: string
  value: string
  note: string
  icon: LucideIcon
  tone?: "neutral" | "positive" | "attention" | "negative"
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
    <div className="flex min-h-24 min-w-0 items-start gap-2.5 bg-card px-3 py-4 sm:gap-3 sm:px-4">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className={`size-4 ${toneClass}`} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground sm:text-[11px]">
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

function SnapshotMetric({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="min-w-0 bg-background px-3 py-4 sm:px-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-display text-xl font-semibold leading-tight tabular-nums text-foreground sm:text-2xl">
        {value}
      </dd>
      <p className="mt-1 text-xs leading-4 text-muted-foreground">{note}</p>
    </div>
  )
}
