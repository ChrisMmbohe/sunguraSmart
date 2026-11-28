import { Building2, CheckCircle2, CircleAlert, Rabbit, Users } from "lucide-react"
import { dbConnect, Rabbit as RabbitModel, User } from "@/database"
import { requireAdminPermission } from "@/lib/admin-auth"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default async function AdminDashboardPage() {
  await requireAdminPermission("view_users")
  await dbConnect()

  const now = new Date()
  const twelveMonthsAgo = new Date(now)
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11)
  twelveMonthsAgo.setDate(1)

  const [totalUsers, activeUsers, incompleteUsers, rabbitPopulation, recentUsers, growth] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ accountStatus: { $ne: "suspended" }, onboardingCompleted: true }),
      User.countDocuments({ onboardingCompleted: false }),
      RabbitModel.countDocuments(),
      User.find().sort({ createdAt: -1 }).limit(6).lean(),
      User.aggregate([
        { $match: { createdAt: { $gte: twelveMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
    ])

  const growthMap = new Map(
    growth.map((item: { _id: { year: number; month: number }; count: number }) =>
      [`${item._id.year}-${item._id.month}`, item.count]
    )
  )
  const growthBars = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(twelveMonthsAgo)
    date.setMonth(date.getMonth() + index)
    return { label: date.toLocaleDateString("en-US", { month: "short" }), count: growthMap.get(`${date.getFullYear()}-${date.getMonth() + 1}`) ?? 0 }
  })
  const maxGrowth = Math.max(...growthBars.map((item) => item.count), 1)

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-border pb-6">
        <p className="eyebrow">Platform administration</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Admin overview</h1>
        <p className="mt-2 text-sm text-muted-foreground">Real-time platform metrics from SunguraSmart data.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Registered farms" value={totalUsers} icon={Building2} />
        <Metric label="Active onboarded" value={activeUsers} icon={Users} />
        <Metric label="Rabbit population" value={rabbitPopulation} icon={Rabbit} />
        <Metric label="Incomplete onboarding" value={incompleteUsers} icon={CircleAlert} />
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,.6fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Farm registrations</CardTitle>
            <CardDescription>New farms over the last 12 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-44 items-end gap-2" role="img" aria-label="Monthly farm registrations">
              {growthBars.map((item) => (
                <div key={item.label} className="flex h-full flex-1 flex-col justify-end gap-1">
                  <span className="text-center text-xs text-muted-foreground">{item.count}</span>
                  <div
                    className="w-full rounded-t-md bg-primary/70"
                    style={{ height: `${Math.max((item.count / maxGrowth) * 80, item.count ? 8 : 2)}%` }}
                  />
                  <span className="text-center text-[10px] text-muted-foreground">{item.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Attention</CardTitle>
            <CardDescription>Operational items requiring review</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <HealthRow label="Onboarding incomplete" value={incompleteUsers} warning />
            <HealthRow label="Database" value="Operational" />
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Recently registered farms</CardTitle>
          <CardDescription>Latest real User records</CardDescription>
        </CardHeader>
        <CardContent>
          {recentUsers.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No registered farms yet.</p>
          ) : (
            <div className="divide-y">
              {recentUsers.map((user) => (
                <div key={String(user._id)} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{user.farmName}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <Badge variant="outline">{user.onboardingCompleted ? "Onboarded" : "Pending"}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  )
}

function Metric({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Users }) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 px-5 py-5">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-2xl font-semibold">{value.toLocaleString()}</p>
        </div>
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
      </CardContent>
    </Card>
  )
}

function HealthRow({ label, value, warning = false }: { label: string; value: number | string; warning?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-xl border px-3 py-3 text-sm">
      <span>{label}</span>
      <span className={`flex items-center gap-1.5 ${warning ? "text-amber-700" : "text-primary"}`}>
        {warning ? <CircleAlert className="size-4" /> : <CheckCircle2 className="size-4" />}
        {typeof value === "number" ? value.toLocaleString() : value}
      </span>
    </div>
  )
}
