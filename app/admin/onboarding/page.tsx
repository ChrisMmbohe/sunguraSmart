import { dbConnect, User } from "@/database"
import { requireAdminPermission } from "@/lib/admin-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function AdminOnboardingPage() {
  await requireAdminPermission("view_users")
  await dbConnect()
  const [complete, incomplete, recent] = await Promise.all([
    User.countDocuments({ onboardingCompleted: true }),
    User.countDocuments({ onboardingCompleted: false }),
    User.find({ onboardingCompleted: false }).sort({ createdAt: -1 }).limit(20).lean(),
  ])
  const total = complete + incomplete
  const rate = total ? Math.round((complete / total) * 100) : 0

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-border pb-6"><p className="eyebrow">Customers</p><h1 className="mt-2 text-3xl font-semibold">Onboarding</h1></header>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Completion rate" value={`${rate}%`} />
        <Stat label="Complete" value={complete.toLocaleString()} />
        <Stat label="Incomplete" value={incomplete.toLocaleString()} />
      </div>
      <Card><CardHeader><CardTitle>Accounts needing onboarding</CardTitle></CardHeader><CardContent>
        {recent.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">No incomplete onboarding accounts.</p> : (
          <div className="divide-y">{recent.map((user) => <div key={String(user._id)} className="flex justify-between py-3"><span><span className="block font-medium">{user.farmName}</span><span className="text-xs text-muted-foreground">{user.email}</span></span><span className="text-xs text-muted-foreground">{new Date(user.createdAt).toLocaleDateString()}</span></div>)}</div>
        )}
      </CardContent></Card>
    </main>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return <Card><CardContent className="py-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></CardContent></Card>
}
