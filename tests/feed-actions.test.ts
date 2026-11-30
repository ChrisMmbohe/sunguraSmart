import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  dbConnect: vi.fn(),
  revalidatePath: vi.fn(),
  FeedType: {
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
    updateOne: vi.fn(),
  },
  FeedLog: {
    findOne: vi.fn(),
    deleteOne: vi.fn(),
  },
  Cage: { findOne: vi.fn() },
  FeedLogConstructor: vi.fn(),
  FeedTypeConstructor: vi.fn(),
  ExpenseConstructor: vi.fn(),
}))

vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }))
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }))
vi.mock("@/database", () => ({
  dbConnect: mocks.dbConnect,
  FeedType: mocks.FeedType,
  FeedLog: Object.assign(mocks.FeedLogConstructor, mocks.FeedLog),
  Cage: mocks.Cage,
  Expense: new Proxy(function Expense() {}, {
    construct: (_target, args) => mocks.ExpenseConstructor(...args),
  }),
  ExpenseCategory: { FEED: "FEED" },
  PaymentMethod: { CASH: "CASH" },
}))

import { createFeedLog, deleteFeedLog, updateFeedLog } from "@/app/feeds/actions"

const validLog = {
  feedType: "507f1f77bcf86cd799439011",
  direction: "consumption" as const,
  quantity: 15,
  date: "2026-11-29",
}

beforeEach(() => {
  mocks.auth.mockResolvedValue({ userId: "tenant-a" })
  mocks.dbConnect.mockResolvedValue(undefined)
  mocks.Cage.findOne.mockResolvedValue(null)
  mocks.FeedType.findOne.mockResolvedValue({
    _id: validLog.feedType,
    stockOnHand: 10,
    unit: "kg",
    name: "Pellets",
  })
  mocks.FeedType.findOneAndUpdate.mockResolvedValue({
    _id: validLog.feedType,
    stockOnHand: 0,
  })
  mocks.FeedLogConstructor.mockImplementation((values) => ({
    ...values,
    $locals: {},
    save: vi.fn().mockResolvedValue(undefined),
  }))
  mocks.ExpenseConstructor.mockImplementation((values) => ({
    ...values,
    save: vi.fn().mockResolvedValue(undefined),
  }))
})

describe("feed action authentication and tenant isolation", () => {
  it("rejects unauthenticated feed-log creation", async () => {
    mocks.auth.mockResolvedValue({ userId: null })
    const result = await createFeedLog(validLog)
    expect(result.success).toBe(false)
    expect(result.error).toContain("signed in")
  })

  it("rejects a feed reference outside the tenant", async () => {
    mocks.FeedType.findOne.mockResolvedValue(null)
    const result = await createFeedLog(validLog)
    expect(result.success).toBe(false)
    expect(result.error).toContain("not found")
  })

  it("rejects cross-tenant feed-log editing", async () => {
    mocks.FeedLog.findOne.mockResolvedValue(null)
    const result = await updateFeedLog("507f191e810c19729de860ea", validLog)
    expect(result.success).toBe(false)
    expect(result.error).toContain("not found")
  })

  it("rejects cross-tenant feed-log deletion", async () => {
    mocks.FeedLog.findOne.mockResolvedValue(null)
    const result = await deleteFeedLog("507f191e810c19729de860ea")
    expect(result.success).toBe(false)
    expect(result.error).toContain("not found")
  })
})

describe("insufficient-stock and inventory reconciliation", () => {
  it("rejects consumption exceeding stock without saving a log", async () => {
    mocks.FeedType.findOneAndUpdate.mockResolvedValue(null)
    const result = await createFeedLog(validLog)
    expect(result.success).toBe(false)
    expect(result.error).toContain("Insufficient stock")
    expect(mocks.FeedLogConstructor).not.toHaveBeenCalled()
  })

  it("creates a consumption record after atomically decreasing stock", async () => {
    mocks.FeedType.findOneAndUpdate.mockResolvedValue({
      _id: validLog.feedType,
      stockOnHand: 0,
    })
    const result = await createFeedLog(validLog)
    expect(result.success).toBe(true)
    expect(mocks.FeedType.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ stockOnHand: { $gte: 15 } }),
      { $inc: { stockOnHand: -15 } },
      { new: true },
    )
  })

  it("creates a restock record and increases stock", async () => {
    const result = await createFeedLog({ ...validLog, direction: "restock", quantity: 5 })
    expect(result.success).toBe(true)
    expect(mocks.FeedType.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ _id: validLog.feedType }),
      { $inc: { stockOnHand: 5 } },
      { new: true },
    )
  })

  it("rejects editing that would make stock negative", async () => {
    mocks.FeedLog.findOne.mockResolvedValue({
      _id: "507f191e810c19729de860ea",
      feedType: validLog.feedType,
      direction: "restock",
      quantity: 1,
      save: vi.fn().mockResolvedValue(undefined),
    })
    mocks.FeedType.findOne.mockResolvedValue({
      _id: validLog.feedType,
      stockOnHand: 10,
      unit: "kg",
    })
    mocks.FeedType.findOneAndUpdate.mockResolvedValue(null)
    const result = await updateFeedLog("507f191e810c19729de860ea", {
      ...validLog,
      quantity: 20,
    })
    expect(result.success).toBe(false)
  })

  it("deletion is tenant-scoped and reverses stock", async () => {
    mocks.FeedLog.findOne.mockResolvedValue({
      _id: "507f191e810c19729de860ea",
      feedType: validLog.feedType,
      direction: "consumption",
      quantity: 5,
    })
    mocks.FeedType.findOne.mockResolvedValue({
      _id: validLog.feedType,
      stockOnHand: 10,
      unit: "kg",
    })
    mocks.FeedType.findOneAndUpdate.mockResolvedValue({ stockOnHand: 15 })
    mocks.FeedLog.deleteOne.mockResolvedValue({ deletedCount: 1 })

    const result = await deleteFeedLog("507f191e810c19729de860ea")
    expect(result.success).toBe(true)
    expect(mocks.FeedLog.deleteOne).toHaveBeenCalledWith({
      _id: "507f191e810c19729de860ea",
      userId: "tenant-a",
    })
  })
})
