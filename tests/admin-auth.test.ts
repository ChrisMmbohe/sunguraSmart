import assert from "node:assert/strict"
import test from "node:test"

import {
  hasAdminPermission,
  normalizeAdminRole,
  type AdminPermission,
  type AdminRole,
} from "../lib/admin-rbac"

test("normalizeAdminRole accepts only known administrative roles", () => {
  const roles: unknown[] = [
    "farmer",
    "super_admin",
    "platform_admin",
    "support_admin",
    "finance_admin",
    "read_only_admin",
    "superadmin",
    null,
  ]

  assert.equal(normalizeAdminRole("farmer"), null)
  assert.deepEqual(
    roles.map(normalizeAdminRole).filter((role) => role !== null),
    ["super_admin", "platform_admin", "support_admin", "finance_admin", "read_only_admin"],
  )
})

test("administrative permission matrix follows least privilege", () => {
  const matrix: Array<[AdminRole, AdminPermission, boolean]> = [
    ["super_admin", "manage_admins", true],
    ["platform_admin", "manage_admins", false],
    ["support_admin", "manage_users", true],
    ["support_admin", "manage_finance", false],
    ["finance_admin", "view_finance", true],
    ["finance_admin", "manage_users", false],
    ["read_only_admin", "view_users", true],
    ["read_only_admin", "manage_users", false],
  ]

  for (const [role, permission, expected] of matrix) {
    assert.equal(
      hasAdminPermission(role, permission),
      expected,
      `${role} should ${expected ? "have" : "not have"} ${permission}`,
    )
  }
})
