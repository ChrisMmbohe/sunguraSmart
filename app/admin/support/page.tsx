import { requireAdminPermission } from "@/lib/admin-auth"
import { NotConfigured } from "@/app/admin/not-configured"

export default async function SupportPage() {
  await requireAdminPermission("manage_support")
  return <NotConfigured title="Support" description="No support ticket model or workflow exists yet." />
}
