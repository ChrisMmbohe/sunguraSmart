import { describe, expect, it } from "vitest"
import {
  feedLogFormPayloadSchema,
  feedTypeFormPayloadSchema,
} from "@/app/feeds/types"

describe("feed type payload validation", () => {
  const valid = {
    name: "Grower pellets",
    category: "pellets",
    unit: "kg",
    stockOnHand: 10,
    reorderThreshold: 2,
    costPerUnit: 1.5,
    consumptionRatePerRabbit: 0.1,
    consumptionPeriodDays: 7,
  }

  it("accepts a valid feed type", () => {
    expect(feedTypeFormPayloadSchema.safeParse(valid).success).toBe(true)
  })

  it("rejects missing names", () => {
    expect(feedTypeFormPayloadSchema.safeParse({ ...valid, name: "" }).success).toBe(false)
  })

  it("rejects negative stock", () => {
    expect(feedTypeFormPayloadSchema.safeParse({ ...valid, stockOnHand: -1 }).success).toBe(false)
  })

  it("rejects negative cost", () => {
    expect(feedTypeFormPayloadSchema.safeParse({ ...valid, costPerUnit: -0.1 }).success).toBe(false)
  })

  it("rejects invalid threshold values", () => {
    expect(feedTypeFormPayloadSchema.safeParse({ ...valid, reorderThreshold: -1 }).success).toBe(false)
  })
})

describe("feed log payload validation", () => {
  const valid = {
    feedType: "507f1f77bcf86cd799439011",
    direction: "consumption" as const,
    quantity: 2,
    date: "2026-11-29",
  }

  it("accepts a restock", () => {
    expect(feedLogFormPayloadSchema.safeParse({ ...valid, direction: "restock" }).success).toBe(true)
  })

  it("accepts a consumption", () => {
    expect(feedLogFormPayloadSchema.safeParse(valid).success).toBe(true)
  })

  it("rejects zero quantity", () => {
    expect(feedLogFormPayloadSchema.safeParse({ ...valid, quantity: 0 }).success).toBe(false)
  })

  it("rejects negative quantity", () => {
    expect(feedLogFormPayloadSchema.safeParse({ ...valid, quantity: -1 }).success).toBe(false)
  })

  it("rejects missing feed reference", () => {
    expect(feedLogFormPayloadSchema.safeParse({ ...valid, feedType: "" }).success).toBe(false)
  })
})
