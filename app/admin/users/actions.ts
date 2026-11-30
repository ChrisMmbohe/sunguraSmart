"use server"

import { revalidatePath } from "next/cache"
import { clerkClient } from "@clerk/nextjs/server"
import { dbConnect, AdminAuditLog, User } from "@/database"
import { requireAdminPermission } from "@/lib/admin-auth"
import type { UserRole } from "@/database"

export async function setUserAccountStatus(clerkId: string, status: "active" | "suspended", reason: string) {
  if (!["active", "suspended"].includes(status)) return { success: false, error: "Invalid account status." }
  if (!clerkId.trim()) return { success: false, error: "Invalid user." }

  const admin = await requireAdminPermission("manage_users")
  await dbConnect()

  const user = await User.findOneAndUpdate(
    { clerkId },
    { $set: { accountStatus: status } },
    { new: true }
  )
  if (!user) return { success: false, error: "User not found." }

  await AdminAuditLog.create({
    actorClerkId: admin.userId,
    actorEmail: admin.email ?? undefined,
    actorRole: admin.role,
    action: status === "suspended" ? "user.suspended" : "user.reactivated",
    targetType: "User",
    targetId: String(user._id),
    metadata: { clerkId, reason: reason.trim() || undefined },
  })

  revalidatePath("/admin/users")
  revalidatePath(`/admin/users/${clerkId}`)
  return { success: true }
}

export async function setUserRole(
  clerkId: string,
  role: UserRole,
) {
  const admin = await requireAdminPermission("manage_admins")
  if (!clerkId.trim()) return { success: false, error: "Invalid user." }
  if (!["farmer", "super_admin", "platform_admin", "support_admin", "finance_admin", "read_only_admin"].includes(role)) {
    return { success: false, error: "Invalid role." }
  }
  if (clerkId === admin.userId) return { success: false, error: "You cannot change your own role." }

  await dbConnect()
  const user = await User.findOneAndUpdate(
    { clerkId },
    { $set: { role } },
    { new: true, runValidators: true },
  )
  if (!user) return { success: false, error: "User not found." }

  const client = await clerkClient()
  await client.users.updateUserMetadata(clerkId, {
    publicMetadata: { role },
  })

  await AdminAuditLog.create({
    actorClerkId: admin.userId,
    actorEmail: admin.email ?? undefined,
    actorRole: admin.role,
    action: "user.role_changed",
    targetType: "User",
    targetId: String(user._id),
    metadata: { clerkId, role },
  })

  revalidatePath("/admin/admin-users")
  revalidatePath("/admin/users")
  revalidatePath(`/admin/users/${clerkId}`)
  return { success: true }
}
