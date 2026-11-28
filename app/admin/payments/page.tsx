import { requireAdminPermission } from "@/lib/admin-auth"
import { NotConfigured } from "@/app/admin/not-configured"

export default async function PaymentsPage() {
  await requireAdminPermission("view_finance")
  return <NotConfigured title="Payments" description="No payment provider or transaction model is configured in the application." />
}
