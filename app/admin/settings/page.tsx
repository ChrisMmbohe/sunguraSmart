import { requireAdminPermission } from "@/lib/admin-auth"
import { NotConfigured } from "@/app/admin/not-configured"

export default async function SettingsPage() {
  await requireAdminPermission("manage_settings")
  return <NotConfigured title="Settings" description="No persisted platform-settings model exists. Environment and Clerk secrets remain managed outside application data." />
}
