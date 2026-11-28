import { dbConnect, User } from "@/database"
import { requireAdminPermission } from "@/lib/admin-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { UserRoleForm } from "@/components/admin/user-role-form"

export default async function AdminUsersPage() {
  await requireAdminPermission("manage_admins")
  await dbConnect()
  const users = await User.find({
    role: { $in: ["super_admin", "platform_admin", "support_admin", "finance_admin", "read_only_admin"] },
  }).sort({ createdAt: -1 }).lean()
  const farmers = await User.find({ role: { $in: [null, "farmer"] } }).sort({ createdAt: -1 }).limit(100).lean()

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-border pb-6">
        <p className="eyebrow">Platform</p>
        <h1 className="mt-2 text-3xl font-semibold">Admin users</h1>
        <p className="mt-2 text-sm text-muted-foreground">Database-backed roles synchronized with Clerk metadata.</p>
      </header>

      <Card>
        <CardHeader><CardTitle>Administrators</CardTitle></CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No database administrators have been assigned.</p>
          ) : (
            <div className="divide-y">
              {users.map((user) => (
                <div key={String(user._id)} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0"><p className="truncate font-medium">{user.farmName}</p><p className="truncate text-xs text-muted-foreground">{user.email}</p></div>
                  <UserRoleForm clerkId={user.clerkId} role={user.role} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Assign a role</CardTitle></CardHeader>
        <CardContent>
          {farmers.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No farmer accounts are available.</p>
          ) : (
            <div className="divide-y">
              {farmers.map((user) => (
                <div key={String(user._id)} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0"><p className="truncate font-medium">{user.farmName}</p><p className="truncate text-xs text-muted-foreground">{user.email}</p></div>
                  <UserRoleForm clerkId={user.clerkId} role={user.role ?? "farmer"} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
