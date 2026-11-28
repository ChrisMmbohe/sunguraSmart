import { dbConnect, Rabbit, Sale, User } from "@/database"
import { requireAdminPermission } from "@/lib/admin-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function AdminAnalyticsPage() {
  await requireAdminPermission("view_users")
  await dbConnect()
  const [users, rabbits, sales] = await Promise.all([
    User.countDocuments(),
    Rabbit.countDocuments(),
    Sale.aggregate([{ $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: "$totalAmount" } } }]),
  ])
  const commercial = sales[0] as { count?: number; revenue?: number } | undefined

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-border pb-6"><p className="eyebrow">Analytics</p><h1 className="mt-2 text-3xl font-semibold">Platform analytics</h1></header>
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Registered farms" value={users} />
        <Metric label="Rabbit population" value={rabbits} />
        <Metric label="Farm sales recorded" value={commercial?.count ?? 0} />
      </div>
      <Card><CardHeader><CardTitle>Commercial data</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">Recorded sale revenue: <strong className="text-foreground">{(commercial?.revenue ?? 0).toLocaleString()}</strong></p><p className="mt-2 text-xs text-muted-foreground">Subscription and payment analytics are unavailable until payment infrastructure is configured.</p></CardContent></Card>
    </main>
  )
}

function Metric({ label, value }: { label: string; value: number }) {
  return <Card><CardContent className="py-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{value.toLocaleString()}</p></CardContent></Card>
}
