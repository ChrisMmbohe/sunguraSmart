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

export const ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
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

export function hasAdminPermission(role: AdminRole, permission: AdminPermission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission)
}
