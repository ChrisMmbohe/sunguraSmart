import "server-only"

import { auth, clerkClient } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { dbConnect, User } from "@/database"
import {
  hasAdminPermission,
  normalizeAdminRole,
  type AdminPermission,
  type AdminRole,
} from "@/lib/admin-rbac"

export type { AdminPermission, AdminRole } from "@/lib/admin-rbac"

export async function getAdminSession(): Promise<{
  userId: string
  role: AdminRole
  email: string | null
}> {
  const { userId, sessionClaims } = await auth()
  if (!userId) redirect("/sign-in?redirect_url=/admin")

  await dbConnect()
  const dbUser = await User.findOne({ clerkId: userId })
  let role = normalizeAdminRole(dbUser?.role)

  if (dbUser?.accountStatus === "suspended") redirect("/dashboard")

  // Compatibility fallback for existing installations during Clerk metadata migration.
  const sessionMetadata = sessionClaims?.metadata as { role?: unknown } | undefined
  if (!role) role = normalizeAdminRole(sessionMetadata?.role)
  if (!role) {
    const client = await clerkClient()
    const user = await client.users.getUser(userId)
    role = normalizeAdminRole(user.publicMetadata?.role)
  }

  if (!role) {
    const client = await clerkClient()
    const user = await client.users.getUser(userId)
    const email = user.emailAddresses.find((item) =>
      item.id === user.primaryEmailAddressId
    )?.emailAddress?.toLowerCase()
    const allowlist = (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
    if (email && allowlist.includes(email)) role = "super_admin"
  }

  if (!role) redirect("/dashboard")

  const client = await clerkClient()
  const user = await client.users.getUser(userId)
  const email = user.emailAddresses.find((item) =>
    item.id === user.primaryEmailAddressId
  )?.emailAddress ?? null

  return { userId, role, email }
}

export async function requireAdminPermission(permission: AdminPermission) {
  const admin = await getAdminSession()
  if (!hasAdminPermission(admin.role, permission)) {
    redirect("/admin")
  }
  return admin
}
