import type { CSSProperties } from "react"
import Link from "next/link"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { StatCard } from "@/components/dashboard/stat-card"
import { RevenueExpenseChart, PopulationByBreedChart } from "@/components/dashboard/dashboard-charts"
import {
  AttentionPanel,
  type DueBreedingItem,
  type UpcomingScheduleItem,
} from "@/components/dashboard/attention-panel"
import { LowStockPanel, type LowStockItem } from "@/components/dashboard/low-stock-panel"
import { CageOccupancyCard } from "@/components/dashboard/cage-occupancy-card"
import {
  ArrowRight,
  CalendarClock,
  DollarSign,
  Rabbit as RabbitIcon,
  HeartPulse,
  AlertTriangle,
  Baby,
  Utensils,
  Skull,
} from "lucide-react"
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { resolveOnboardingRoute } from "@/lib/onboarding-routing"
import {
  dbConnect,
  Rabbit,
  Breed,
  Breeding,
  Sale,
  Expense,
  FeedLog,
  FeedType,
  Litter,
  Cage,
  HealthRecord,
  Schedule,
  RabbitStatus,
  HealthStatus,
  HealthRecordOutcome,
} from "@/database"
import type { IBreeding, ISchedule, IRabbit } from "@/database"

interface DashboardBreedingLean extends Omit<IBreeding, "doe" | "buck"> {
  doe: Pick<IRabbit, "_id" | "name" | "tagNumber"> | null
  buck: Pick<IRabbit, "_id" | "name" | "tagNumber"> | null
}

interface DashboardScheduleLean extends Omit<ISchedule, "rabbit"> {
  rabbit: Pick<IRabbit, "_id" | "name" | "tagNumber"> | null
}

// ---------------------------------------------------------------------------
// Data loading
// ---------------------------------------------------------------------------

interface DashboardStats {
  population: {
    total: number
    active: number
    quarantined: number
    byBreed: { name: string; count: number }[]
  }
  breeding: {
    kindlingRatePct: number
    weaningSurvivalRatePct: number
    avgLitterSize: number
    activeLitters: number
    kitsBornThisMonth: number
  }
  financial: {
    revenue: number
    expenses: number
    profit: number
    profitMarginPct: number
    monthlyTrend: { month: string; revenue: number; expenses: number }[]
  }
  health: {
    sick: number
    mortalityRatePct: number
  }
  feed: {
    gramsPerRabbitPerDay: number
    lowStock: LowStockItem[]
  }
  cages: {
    totalCages: number
    occupiedCages: number
    totalCapacity: number
    occupiedSlots: number
    occupancyPct: number
    availableSlots: number
  }
  attention: {
    dueBreedings: DueBreedingItem[]
    upcomingSchedule: UpcomingScheduleItem[]
  }
}

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]

/** Builds a fixed 6-month x-axis and fills in revenue/expense totals wherever we have them. */
function buildMonthlyTrend(
  revenue: { year: number; month: number; total: number }[],
  expenses: { year: number; month: number; total: number }[],
  months = 6
) {
  const revenueMap = new Map(revenue.map((r) => [`${r.year}-${r.month}`, r.total]))
  const expenseMap = new Map(expenses.map((e) => [`${e.year}-${e.month}`, e.total]))

  const points: { month: string; revenue: number; expenses: number }[] = []
  const cursor = new Date()
  cursor.setDate(1)

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(cursor)
    d.setMonth(cursor.getMonth() - i)
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`
    points.push({
      month: MONTH_LABELS[d.getMonth()],
      revenue: revenueMap.get(key) ?? 0,
      expenses: expenseMap.get(key) ?? 0,
    })
  }

  return points
}

const emptyStats: DashboardStats = {
  population: { total: 0, active: 0, quarantined: 0, byBreed: [] },
  breeding: { kindlingRatePct: 0, weaningSurvivalRatePct: 0, avgLitterSize: 0, activeLitters: 0, kitsBornThisMonth: 0 },
  financial: { revenue: 0, expenses: 0, profit: 0, profitMarginPct: 0, monthlyTrend: buildMonthlyTrend([], []) },
  health: { sick: 0, mortalityRatePct: 0 },
  feed: { gramsPerRabbitPerDay: 0, lowStock: [] },
  cages: { totalCages: 0, occupiedCages: 0, totalCapacity: 0, occupiedSlots: 0, occupancyPct: 0, availableSlots: 0 },
  attention: { dueBreedings: [], upcomingSchedule: [] },
}

async function getDashboardStats(userId: string): Promise<DashboardStats> {
  await dbConnect()

  const days30Ago = new Date(Date.now() - 30 * 86_400_000)

  const [
    population,
    breeds,
    breedingSuccess,
    profitReport,
    litterAnalytics,
    feedEfficiency,
    lowStockFeedTypes,
    cageStats,
    sickCount,
    deaths30Days,
    revTrend,
    expTrend,
    dueBreedings,
    upcomingSchedule,
  ] = await Promise.all([
    Rabbit.getPopulationStats(userId),
    Breed.find({ userId }).select("name").lean(),
    Breeding.getBreedingSuccessRate(userId),
    Expense.getNetProfitReport(userId),
    Litter.getLitterAnalytics(userId),
    FeedLog.getFeedEfficiency(userId),
    FeedType.lowStock(userId),
    Cage.getOccupancyStats(userId),
    Rabbit.countDocuments({
      userId,
      healthStatus: { $in: [HealthStatus.SICK, HealthStatus.RECOVERING, HealthStatus.QUARANTINED] },
    }),
    HealthRecord.countDocuments({
      userId,
      outcome: HealthRecordOutcome.DECEASED,
      date: { $gte: days30Ago },
    }),
    Sale.monthlyRevenueTrend(userId, 6),
    Expense.monthlyExpenseTrend(userId, 6),
    Breeding.findDueSoon(userId, 5).populate("doe buck", "name tagNumber").lean<DashboardBreedingLean[]>(),
    Schedule.findUpcoming(userId, 7).populate("rabbit", "name tagNumber").lean<DashboardScheduleLean[]>(),
  ])

  const breedNameById = new Map(breeds.map((b) => [String(b._id), b.name]))
  const byBreed = population.byBreed
    .map((b) => ({ name: breedNameById.get(String(b.breedId)) ?? "Unknown", count: b.count }))
    .sort((a, b) => b.count - a.count)

  const active = population.byStatus.find((s) => s.status === RabbitStatus.ACTIVE)?.count ?? 0
  const quarantined = population.byHealthStatus.find((h) => h.healthStatus === HealthStatus.QUARANTINED)?.count ?? 0

  const now = Date.now()

  return {
    population: { total: population.total, active, quarantined, byBreed },
    breeding: {
      kindlingRatePct: breedingSuccess.successRate * 100,
      weaningSurvivalRatePct: litterAnalytics.avgWeaningSurvivalRate * 100,
      avgLitterSize: litterAnalytics.avgLitterSize,
      activeLitters: litterAnalytics.activeLitters,
      kitsBornThisMonth: litterAnalytics.kitsBornThisMonth,
    },
    financial: {
      revenue: profitReport.totalRevenue,
      expenses: profitReport.totalExpenses,
      profit: profitReport.netProfit,
      profitMarginPct: profitReport.profitMarginPct,
      monthlyTrend: buildMonthlyTrend(revTrend, expTrend),
    },
    health: {
      sick: sickCount,
      mortalityRatePct: population.total > 0 ? (deaths30Days / population.total) * 100 : 0,
    },
    feed: {
      gramsPerRabbitPerDay: feedEfficiency.pelletsGramsPerRabbitPerDay,
      lowStock: lowStockFeedTypes.map((f) => ({
        id: String(f._id),
        name: f.name,
        category: f.category,
        stockOnHand: f.stockOnHand,
        unit: f.unit,
        reorderThreshold: f.reorderThreshold,
      })),
    },
    cages: cageStats,
    attention: {
      dueBreedings: dueBreedings.map((b) => ({
        id: String(b._id),
        doeName: b.doe?.name ?? b.doe?.tagNumber ?? "Doe",
        buckName: b.buck?.name ?? b.buck?.tagNumber ?? "Buck",
        expectedDueDate: b.expectedDueDate,
        isOverdue: b.expectedDueDate.getTime() < now,
      })),
      upcomingSchedule: upcomingSchedule.map((s) => ({
        id: String(s._id),
        title: s.title,
        type: s.type,
        dueDate: s.dueDate,
        rabbitName: s.rabbit?.name ?? s.rabbit?.tagNumber,
        isOverdue: s.dueDate.getTime() < now,
      })),
    },
  }
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const kes = new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 })

export default async function Page() {
  const { userId } = await auth()
  if (userId) {
    const decision = await resolveOnboardingRoute(userId, "/dashboard")
    if (decision.destination) redirect(decision.destination)
  } else {
    redirect("/sign-in")
  }
  const stats = userId ? await getDashboardStats(userId) : emptyStats

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 56)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as CSSProperties
      }
    >
      <AppSidebar />
      <SidebarInset>
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
          <header className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" />
                {new Date().toLocaleDateString("en-KE", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                Farm overview
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                A clear view of your herd, production, and day-to-day operations.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline">
                <Link href="/schedule">
                  <CalendarClock className="mr-2 size-4" />
                  Review schedule
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/reports">
                  Explore reports
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
            </div>
          </header>

          <section aria-labelledby="snapshot-heading" className="space-y-4">
            <div>
              <p className="eyebrow">At a glance</p>
              <h2 id="snapshot-heading" className="mt-1 font-display text-xl font-semibold tracking-tight">
                Farm snapshot
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:gap-4">
              <StatCard
                label="Total Rabbits"
                value={stats.population.total.toLocaleString()}
                icon={RabbitIcon}
                iconClassName="text-primary"
                valueClassName="text-primary"
                accentClassName="bg-primary"
                caption={
                  <>
                    <span className="font-medium text-primary">{stats.population.active} active</span>
                    {stats.population.quarantined > 0 && (
                      <>
                        {" · "}
                        <span className="text-amber-600">{stats.population.quarantined} quarantined</span>
                      </>
                    )}
                  </>
                }
              />
              <StatCard
                label="Breeding Success"
                value={`${stats.breeding.kindlingRatePct.toFixed(0)}%`}
                icon={HeartPulse}
                iconClassName="text-accent"
                valueClassName="text-accent"
                accentClassName="bg-accent"
                caption={
                  <>
                    {stats.breeding.weaningSurvivalRatePct.toFixed(0)}% weaning survival ·{" "}
                    {stats.breeding.avgLitterSize.toFixed(1)} kits avg
                  </>
                }
              />
              <StatCard
                label="Revenue"
                value={kes.format(stats.financial.revenue)}
                icon={DollarSign}
                iconClassName="text-primary"
                valueClassName="text-primary"
                accentClassName="bg-primary"
                caption={
                  <>
                    Profit:{" "}
                    <span
                      className={
                        stats.financial.profit >= 0
                          ? "font-medium text-primary"
                          : "font-medium text-destructive"
                      }
                    >
                      {kes.format(Math.abs(stats.financial.profit))}
                    </span>{" "}
                    ({stats.financial.profitMarginPct.toFixed(0)}% margin)
                  </>
                }
              />
              <StatCard
                label="Health Alerts"
                value={String(stats.health.sick)}
                icon={AlertTriangle}
                iconClassName="text-destructive"
                valueClassName="text-destructive"
                accentClassName="bg-destructive"
                caption={stats.health.sick === 0 ? "All rabbits healthy" : "rabbits need attention"}
              />
              <StatCard
                label="Active Litters"
                value={String(stats.breeding.activeLitters)}
                icon={Baby}
                iconClassName="text-accent"
                valueClassName="text-accent"
                accentClassName="bg-accent"
                caption={`${stats.breeding.kitsBornThisMonth} kits born this month`}
              />
              <StatCard
                label="Feed Efficiency"
                value={stats.feed.gramsPerRabbitPerDay.toFixed(0)}
                icon={Utensils}
                iconClassName="text-accent"
                valueClassName="text-accent"
                accentClassName="bg-accent"
                caption="g pellets / rabbit / day (30-day avg)"
              />
              <StatCard
                label="Mortality Rate"
                value={`${stats.health.mortalityRatePct.toFixed(1)}%`}
                icon={Skull}
                iconClassName="text-destructive"
                valueClassName="text-destructive"
                accentClassName="bg-destructive"
                caption="trailing 30 days"
              />
              <CageOccupancyCard {...stats.cages} />
            </div>
          </section>

          <section aria-label="Farm performance" className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(19rem,0.8fr)]">
            <Card className="rounded-2xl border-border shadow-sm">
              <CardHeader className="pb-0">
                <CardTitle className="font-display text-lg">Revenue vs. expenses</CardTitle>
                <CardDescription>Last 6 months</CardDescription>
              </CardHeader>
              <CardContent>
                <RevenueExpenseChart data={stats.financial.monthlyTrend} />
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-border shadow-sm">
              <CardHeader className="pb-0">
                <CardTitle className="font-display text-lg">Population by breed</CardTitle>
                <CardDescription>{stats.population.total} rabbits recorded</CardDescription>
              </CardHeader>
              <CardContent>
                <PopulationByBreedChart data={stats.population.byBreed} />
              </CardContent>
            </Card>
          </section>

          <section aria-label="Items needing attention" className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(19rem,0.8fr)]">
            <div>
              <AttentionPanel
                dueBreedings={stats.attention.dueBreedings}
                upcomingSchedule={stats.attention.upcomingSchedule}
              />
            </div>
            <LowStockPanel items={stats.feed.lowStock} />
          </section>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
