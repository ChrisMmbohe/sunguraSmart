import { notFound } from "next/navigation"
import { dbConnect, Breeding, Cage, Litter, Rabbit, User } from "@/database"
import { requireAdminPermission } from "@/lib/admin-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function AdminFarmDetailPage({
  params,
}: {
  params: Promise<{ clerkId: string }>
}) {
  await requireAdminPermission("view_farms")
  await dbConnect()
  const { clerkId } = await params
  const farm = await User.findOne({ clerkId }).lean()
  if (!farm) notFound()

  const [rabbits, cages, breeding, litters] = await Promise.all([
    Rabbit.countDocuments({ userId: clerkId }),
    Cage.countDocuments({ userId: clerkId }),
    Breeding.countDocuments({ userId: clerkId }),
    Litter.countDocuments({ userId: clerkId }),
  ])

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-border pb-6">
        <p className="eyebrow">Farm detail</p>
        <h1 className="mt-2 font-display text-3xl font-semibold">{farm.farmName}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{farm.location || farm.email}</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Rabbits" value={rabbits} />
        <Stat label="Cages" value={cages} />
        <Stat label="Breeding records" value={breeding} />
        <Stat label="Litters" value={litters} />
      </div>
      <Card>
        <CardHeader><CardTitle>Farm profile</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
          <Detail label="Owner email" value={farm.email} />
          <Detail label="Phone" value={farm.phone || "Not provided"} />
          <Detail label="Currency" value={farm.currency} />
          <Detail label="Status" value={farm.accountStatus === "suspended" ? "Suspended" : "Active"} />
          <Detail label="Onboarding" value={farm.onboardingCompleted ? "Complete" : "Incomplete"} />
          <Detail label="Registered" value={new Date(farm.createdAt).toLocaleDateString()} />
        </CardContent>
      </Card>
    </main>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card><CardContent className="py-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{value.toLocaleString()}</p></CardContent></Card>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4 border-b pb-3"><span className="text-muted-foreground">{label}</span><span className="text-right font-medium">{value}</span></div>
}
