import assert from "node:assert/strict"
import { test } from "node:test"
import {
  assertOwnedByUser,
  assertOwnedReference,
  OwnershipError,
} from "../database/utils/ownership.util"

const tenantA = "user_tenant_a"
const tenantB = "user_tenant_b"

function createReferenceModel(records: Array<{ _id: string; userId: string }>) {
  return {
    async exists(filter: Record<string, unknown>) {
      return records.some(
        (record) =>
          record._id === filter._id &&
          record.userId === filter.userId
      )
        ? { _id: filter._id }
        : null
    },
  }
}

test("tenant A cannot reference tenant B's rabbit", async () => {
  const rabbits = [{ _id: "rabbit_b", userId: tenantB }]
  await assert.rejects(
    assertOwnedReference(createReferenceModel(rabbits), "rabbit_b", tenantA, "Rabbit"),
    OwnershipError
  )
})

test("tenant A can reference tenant A's rabbit", async () => {
  const rabbits = [{ _id: "rabbit_a", userId: tenantA }]
  await assert.doesNotReject(
    assertOwnedReference(createReferenceModel(rabbits), "rabbit_a", tenantA, "Rabbit")
  )
})

test("foreign primary documents are rejected", () => {
  assert.throws(
    () => assertOwnedByUser({ userId: tenantB }, tenantA, "Litter"),
    OwnershipError
  )
})

test("tenant-owned primary documents are accepted", () => {
  assert.doesNotThrow(
    () => assertOwnedByUser({ userId: tenantA }, tenantA, "Litter")
  )
})
