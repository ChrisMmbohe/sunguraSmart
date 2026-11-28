import { requireAdminPermission } from "@/lib/admin-auth"
import { NotConfigured } from "@/app/admin/not-configured"

export default async function SubscriptionsPage() {
  await requireAdminPermission("view_finance")
  return <NotConfigured title="Subscriptions" description="No subscription provider or plan model is configured in the application." />
}
