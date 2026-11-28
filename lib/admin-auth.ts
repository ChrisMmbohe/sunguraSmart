import "server-only"

import { auth, clerkClient } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { dbConnect, User } from "@/database"

export type AdminRole =
  | "super_admin"
  | "platform_admin"
  | "support_admin"
  | "finance_admin"
  | "read_only_admin"

export type AdminPermission =
  | "view_users"
  | "manage_users"
  | "view_farms"
  | "manage_farms"
  | "view_finance"
  | "manage_finance"
  | "manage_support"
  | "manage_admins"
  | "manage_settings"
  | "view_activity"

const ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  super_admin: [
    "view_users", "manage_users", "view_farms", "manage_farms",
    "view_finance", "manage_finance", "manage_support",
    "manage_admins", "manage_settings", "view_activity",
  ],
  platform_admin: [
    "view_users", "manage_users", "view_farms", "manage_farms",
    "view_finance", "manage_support", "manage_settings", "view_activity",
  ],
  support_admin: [
    "view_users", "manage_users", "view_farms", "manage_support", "view_activity",
  ],
  finance_admin: [
    "view_users", "view_farms", "view_finance", "manage_finance", "view_activity",
  ],
  read_only_admin: ["view_users", "view_farms", "view_finance", "view_activity"],
}

export function normalizeAdminRole(value: unknown): AdminRole | null {
  if (
    value === "super_admin" ||
    value === "platform_admin" ||
    value === "support_admin" ||
    value === "finance_admin" ||
    value === "read_only_admin"
  ) return value
  return null
}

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
  if (!ROLE_PERMISSIONS[admin.role].includes(permission)) {
    redirect("/admin")
  }
  return admin
}
