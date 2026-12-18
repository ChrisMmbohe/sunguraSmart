import assert from "node:assert/strict"
import { test } from "node:test"
import {
  assertOwnedByUser,
  assertOwnedReference,
  OwnershipError,
} from "../database/utils/ownership.util"
import { Breed } from "../database/models/Breed_model"
import { Breeding } from "../database/models/Breeding_model"
import { Cage } from "../database/models/Cage_model"
import { Disease } from "../database/models/Disease_model"
import { Expense } from "../database/models/Expense_model"
import { FeedLog } from "../database/models/FeedLog_model"
import { FeedType } from "../database/models/FeedType_model"
import { HealthRecord } from "../database/models/HealthRecord_model"
import { Litter } from "../database/models/Litter_model"
import { Rabbit } from "../database/models/Rabbit_model"
import { Sale } from "../database/models/Sale_model"
import { Schedule } from "../database/models/Schedule_model"
import { WeightLog } from "../database/models/WeightLog_model"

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

test("every tenant-owned module declares and exposes tenant isolation", () => {
  const tenantOwnedModels = [
    ["Breeds", Breed],
    ["Breeding", Breeding],
    ["Cages", Cage],
    ["Diseases", Disease],
    ["Expenses", Expense],
    ["Feed logs", FeedLog],
    ["Feed types", FeedType],
    ["Health records", HealthRecord],
    ["Litters", Litter],
    ["Rabbits", Rabbit],
    ["Sales", Sale],
    ["Schedules", Schedule],
    ["Weight logs", WeightLog],
  ] as const

  for (const [moduleName, model] of tenantOwnedModels) {
    const modelSchema = (model as unknown as { schema: { path(name: string): unknown } }).schema
    const userIdPath = modelSchema.path("userId")
    assert.ok(userIdPath, `${moduleName} must declare userId`)
    assert.equal(
      typeof (model as unknown as Record<string, unknown>).findAllByUser,
      "function",
      `${moduleName} must expose findAllByUser`
    )
    assert.equal(
      typeof (model as unknown as Record<string, unknown>).findOneByUser,
      "function",
      `${moduleName} must expose findOneByUser`
    )
    assert.equal(
      typeof (model as unknown as Record<string, unknown>).countByUser,
      "function",
      `${moduleName} must expose countByUser`
    )
  }
})
