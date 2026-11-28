import { dbConnect, AdminAuditLog } from "@/database"
import { requireAdminPermission } from "@/lib/admin-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function AdminActivityPage() {
  await requireAdminPermission("view_activity")
  await dbConnect()
  const logs = await AdminAuditLog.find().sort({ createdAt: -1 }).limit(100).lean()

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-border pb-6"><p className="eyebrow">Platform</p><h1 className="mt-2 text-3xl font-semibold">Activity log</h1></header>
      <Card><CardHeader><CardTitle>Administrative events</CardTitle></CardHeader><CardContent>
        {logs.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No administrative activity recorded.</p> : (
          <div className="divide-y">{logs.map((log) => <div key={String(log._id)} className="py-3"><p className="font-medium">{log.action}</p><p className="text-xs text-muted-foreground">{log.actorEmail || log.actorClerkId} · {log.targetType}{log.targetId ? ` · ${log.targetId}` : ""}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</p></div>)}</div>
        )}
      </CardContent></Card>
    </main>
  )
}
