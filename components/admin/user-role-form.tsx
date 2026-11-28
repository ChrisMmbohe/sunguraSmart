"use client"

import { useTransition } from "react"
import { toast } from "sonner"
import { setUserRole } from "@/app/admin/users/actions"
import type { UserRole } from "@/database"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function UserRoleForm({
  clerkId,
  role,
}: {
  clerkId: string
  role: UserRole
}) {
  const [pending, startTransition] = useTransition()

  function changeRole(nextRole: UserRole) {
    startTransition(async () => {
      const result = await setUserRole(clerkId, nextRole)
      if (result.success) toast.success("User role updated.")
      else toast.error(result.error)
    })
  }

  return (
    <Select value={role} onValueChange={(value) => changeRole(value as UserRole)} disabled={pending}>
      <SelectTrigger className="w-full max-w-64" aria-label="User role">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="farmer">Farmer</SelectItem>
        <SelectItem value="super_admin">Super admin</SelectItem>
        <SelectItem value="platform_admin">Platform admin</SelectItem>
        <SelectItem value="support_admin">Support admin</SelectItem>
        <SelectItem value="finance_admin">Finance admin</SelectItem>
        <SelectItem value="read_only_admin">Read-only admin</SelectItem>
      </SelectContent>
    </Select>
  )
}
