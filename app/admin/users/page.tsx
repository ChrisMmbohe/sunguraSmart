import Link from "next/link"
import { dbConnect, User } from "@/database"
import { requireAdminPermission } from "@/lib/admin-auth"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>
}) {
  await requireAdminPermission("view_users")
  await dbConnect()
  const params = await searchParams
  const q = (params.q ?? "").trim()
  const page = Math.max(Number(params.page ?? "1") || 1, 1)
  const pageSize = 20

  const filter = q
    ? {
        $or: [
          { farmName: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
          { email: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
        ],
      }
    : {}

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    User.countDocuments(filter),
  ])

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-border pb-6">
        <p className="eyebrow">Customers</p>
        <h1 className="mt-2 font-display text-3xl font-semibold">Users</h1>
        <p className="mt-2 text-sm text-muted-foreground">{total.toLocaleString()} registered farm accounts</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Account directory</CardTitle>
          <form className="pt-2">
            <Input name="q" defaultValue={q} placeholder="Search farm or email" />
          </form>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">No users match this search.</p>
          ) : (
            <div className="divide-y">
              {users.map((user) => (
                <Link
                  key={String(user._id)}
                  href={`/admin/users/${encodeURIComponent(user.clerkId)}`}
                  className="flex items-center justify-between gap-4 py-4 hover:bg-muted/40"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{user.farmName}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{user.onboardingCompleted ? "Onboarded" : "Pending"}</Badge>
                    {user.accountStatus === "suspended" && <Badge variant="destructive">Suspended</Badge>}
                  </div>
                </Link>
              ))}
            </div>
          )}
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Page {page}</span>
            {page * pageSize < total && (
              <Link className="font-medium text-primary" href={`/admin/users?q=${encodeURIComponent(q)}&page=${page + 1}`}>
                Next
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
