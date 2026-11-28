import Link from "next/link"
import { dbConnect, Rabbit, User } from "@/database"
import { requireAdminPermission } from "@/lib/admin-auth"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

export default async function AdminFarmsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>
}) {
  await requireAdminPermission("view_farms")
  await dbConnect()
  const params = await searchParams
  const q = (params.q ?? "").trim()
  const page = Math.max(Number(params.page ?? "1") || 1, 1)
  const pageSize = 20
  const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const filter = q ? { $or: [{ farmName: { $regex: safeQ, $options: "i" } }, { location: { $regex: safeQ, $options: "i" } }] } : {}

  const [farms, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    User.countDocuments(filter),
  ])
  const clerkIds = farms.map((farm) => farm.clerkId)
  const counts = await Rabbit.aggregate([
    { $match: { userId: { $in: clerkIds } } },
    { $group: { _id: "$userId", count: { $sum: 1 } } },
  ])
  const countMap = new Map(counts.map((item) => [item._id, item.count]))

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-border pb-6">
        <p className="eyebrow">Customers</p>
        <h1 className="mt-2 font-display text-3xl font-semibold">Farms</h1>
        <p className="mt-2 text-sm text-muted-foreground">{total.toLocaleString()} registered farms</p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Farm directory</CardTitle>
          <form className="pt-2"><Input name="q" defaultValue={q} placeholder="Search farm or location" /></form>
        </CardHeader>
        <CardContent>
          {farms.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">No farms match this search.</p>
          ) : (
            <div className="divide-y">
              {farms.map((farm) => (
                <Link key={String(farm._id)} href={`/admin/farms/${encodeURIComponent(farm.clerkId)}`} className="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_120px_120px] sm:items-center">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{farm.farmName}</p>
                    <p className="truncate text-xs text-muted-foreground">{farm.location || farm.email}</p>
                  </div>
                  <span className="text-sm text-muted-foreground">{countMap.get(farm.clerkId) ?? 0} rabbits</span>
                  <Badge className="w-fit" variant="outline">{farm.onboardingCompleted ? "Active setup" : "Onboarding"}</Badge>
                </Link>
              ))}
            </div>
          )}
          {page * pageSize < total && (
            <Link className="mt-4 inline-block text-sm font-medium text-primary" href={`/admin/farms?q=${encodeURIComponent(q)}&page=${page + 1}`}>Next page</Link>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
