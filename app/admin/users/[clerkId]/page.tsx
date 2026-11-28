import { notFound } from "next/navigation"
import { dbConnect, Rabbit, User } from "@/database"
import { requireAdminPermission } from "@/lib/admin-auth"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { UserStatusForm } from "@/components/admin/user-status-form"
import { UserRoleForm } from "@/components/admin/user-role-form"

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ clerkId: string }>
}) {
  await requireAdminPermission("view_users")
  await dbConnect()
  const { clerkId } = await params
  const user = await User.findOne({ clerkId }).lean()
  if (!user) notFound()

  const rabbitCount = await Rabbit.countDocuments({ userId: clerkId })

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-border pb-6">
        <p className="eyebrow">User detail</p>
        <h1 className="mt-2 font-display text-3xl font-semibold">{user.farmName}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{user.email}</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Farm profile</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Detail label="Location" value={user.location || "Not provided"} />
            <Detail label="Phone" value={user.phone || "Not provided"} />
            <Detail label="Currency" value={user.currency} />
            <Detail label="Rabbits" value={rabbitCount.toLocaleString()} />
            <Detail label="Joined" value={new Date(user.createdAt).toLocaleDateString()} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Account status</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Badge variant="outline">{user.onboardingCompleted ? "Onboarded" : "Onboarding incomplete"}</Badge>
              {user.accountStatus === "suspended" && <Badge variant="destructive">Suspended</Badge>}
            </div>
            <UserRoleForm clerkId={clerkId} role={user.role ?? "farmer"} />
            <UserStatusForm clerkId={clerkId} status={user.accountStatus ?? "active"} />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b pb-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  )
}
