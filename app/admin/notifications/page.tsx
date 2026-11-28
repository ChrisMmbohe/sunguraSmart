import { requireAdminPermission } from "@/lib/admin-auth"
import { NotConfigured } from "@/app/admin/not-configured"

export default async function NotificationsPage() {
  await requireAdminPermission("manage_settings")
  return <NotConfigured title="Notifications" description="No platform notification campaign infrastructure is configured." />
}
