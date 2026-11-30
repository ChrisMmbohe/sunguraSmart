"use server"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"
import { dbConnect, Cage, FeedType, FeedLog, Expense, ExpenseCategory, PaymentMethod } from "@/database"
import { round2 } from "@/database/utils/ownership.util"
import {
  feedTypeFormPayloadSchema,
  feedLogFormPayloadSchema,
  type FeedTypeFormValues,
  type FeedLogFormValues,
  type FeedLogDirection,
} from "./types"

export interface ActionResult {
  success: boolean
  error?: string
}

async function getAuthUserId(): Promise<string> {
  const { userId } = await auth()
  if (!userId) throw new Error("You must be signed in.")
  return userId
}

function describeError(err: unknown): string {
  if (err && typeof err === "object") {
    const anyErr = err as { message?: string; code?: number }
    if (anyErr.code === 11000) return "A feed type with this name already exists."
    if (anyErr.message) return anyErr.message
  }
  return "Something went wrong. Please try again."
}

// ---------------------------------------------------------------------------
// FeedType
// ---------------------------------------------------------------------------

function toFeedTypeDoc(values: FeedTypeFormValues) {
  return {
    name: values.name,
    category: values.category,
    unit: values.unit,
    stockOnHand: values.stockOnHand,
    reorderThreshold: values.reorderThreshold,
    costPerUnit: values.costPerUnit,
    consumptionRatePerRabbit: values.consumptionRatePerRabbit,
    consumptionPeriodDays: values.consumptionPeriodDays,
  }
}

export async function createFeedType(values: FeedTypeFormValues): Promise<ActionResult> {
  const parsed = feedTypeFormPayloadSchema.safeParse(values)
  if (!parsed.success) return { success: false, error: "Please fix the highlighted fields." }

  try {
    const userId = await getAuthUserId()
    await dbConnect()

    const feedType = new FeedType({ ...toFeedTypeDoc(parsed.data), userId })
    await feedType.save()

    revalidatePath("/feeds")
    revalidatePath("/dashboard")
    return { success: true }
  } catch (err) {
    return { success: false, error: describeError(err) }
  }
}

export async function updateFeedType(id: string, values: FeedTypeFormValues): Promise<ActionResult> {
  const parsed = feedTypeFormPayloadSchema.safeParse(values)
  if (!parsed.success) return { success: false, error: "Please fix the highlighted fields." }

  try {
    const userId = await getAuthUserId()
    await dbConnect()

    const feedType = await FeedType.findOne({ _id: id, userId })
    if (!feedType) return { success: false, error: "Feed type not found on your farm." }

    Object.assign(feedType, toFeedTypeDoc(parsed.data))
    await feedType.save()

    revalidatePath("/feeds")
    revalidatePath("/dashboard")
    return { success: true }
  } catch (err) {
    return { success: false, error: describeError(err) }
  }
}

export async function deleteFeedType(id: string): Promise<ActionResult> {
  try {
    const userId = await getAuthUserId()
    await dbConnect()

    const inUse = await FeedLog.exists({ userId, feedType: id })
    if (inUse) {
      return {
        success: false,
        error:
          "This feed type has log entries against it. Delete those logs first, or keep the feed type for history.",
      }
    }

    const result = await FeedType.deleteOne({ _id: id, userId })
    if (result.deletedCount === 0) return { success: false, error: "Feed type not found on your farm." }

    revalidatePath("/feeds")
    revalidatePath("/dashboard")
    return { success: true }
  } catch (err) {
    return { success: false, error: describeError(err) }
  }
}

// ---------------------------------------------------------------------------
// FeedLog
// ---------------------------------------------------------------------------

/** Signed stock impact of a log entry: restocks add, consumption subtracts. */
function directionDelta(direction: FeedLogDirection, quantity: number): number {
  return direction === "restock" ? quantity : -quantity
}

export async function createFeedLog(values: FeedLogFormValues): Promise<ActionResult> {
  const parsed = feedLogFormPayloadSchema.safeParse(values)
  if (!parsed.success) return { success: false, error: "Please fix the highlighted fields." }

  try {
    const userId = await getAuthUserId()
    await dbConnect()

    const data = parsed.data
    const feedType = await FeedType.findOne({ _id: data.feedType, userId })
    if (!feedType) return { success: false, error: "Feed type not found on your farm." }
    const cage = data.cage
      ? await Cage.findOne({ _id: data.cage, userId })
      : null
    if (data.cage && !cage) return { success: false, error: "Cage not found on your farm." }

    const stockFilter = data.direction === "consumption"
      ? { _id: feedType._id, userId, stockOnHand: { $gte: data.quantity } }
      : { _id: feedType._id, userId }
    const stockUpdate = data.direction === "restock"
      ? { $inc: { stockOnHand: data.quantity } }
      : { $inc: { stockOnHand: -data.quantity } }
    const adjustedFeedType = await FeedType.findOneAndUpdate(stockFilter, stockUpdate, { new: true })
    if (!adjustedFeedType) {
      return {
        success: false,
        error: `Insufficient stock. Available: ${round2(feedType.stockOnHand)} ${feedType.unit}.`,
      }
    }

    const log = new FeedLog({
      userId,
      feedType: data.feedType,
      direction: data.direction,
      quantity: data.quantity,
      rabbitsFed: data.rabbitsFed || undefined,
      cage: cage?._id ?? null,
      date: new Date(data.date),
      notes: data.notes || undefined,
    })
    log.$locals.skipStockSync = true
    try {
      await log.save()
    } catch (err) {
      await FeedType.updateOne(
        { _id: feedType._id, userId },
        { $inc: { stockOnHand: data.direction === "restock" ? -data.quantity : data.quantity } },
      )
      throw err
    }

    if (data.direction === "restock" && data.recordExpense && feedType.costPerUnit) {
      const expense = new Expense({
        userId,
        category: ExpenseCategory.FEED,
        description: `Restock: ${feedType.name}`,
        amount: round2(data.quantity * feedType.costPerUnit),
        paymentMethod: PaymentMethod.CASH,
        date: new Date(data.date),
        relatedFeedType: feedType._id,
        vendor: data.vendor || undefined,
      })
      await expense.save()
    }

    revalidatePath("/feeds")
    revalidatePath("/dashboard")
    revalidatePath("/finances")
    return { success: true }
  } catch (err) {
    return { success: false, error: describeError(err) }
  }
}

export async function updateFeedLog(id: string, values: FeedLogFormValues): Promise<ActionResult> {
  const parsed = feedLogFormPayloadSchema.safeParse(values)
  if (!parsed.success) return { success: false, error: "Please fix the highlighted fields." }

  try {
    const userId = await getAuthUserId()
    await dbConnect()

    const data = parsed.data
    const log = await FeedLog.findOne({ _id: id, userId })
    if (!log) return { success: false, error: "Feed log not found on your farm." }

    const cage = data.cage
      ? await Cage.findOne({ _id: data.cage, userId })
      : null
    if (data.cage && !cage) return { success: false, error: "Cage not found on your farm." }

    // The model's stock-sync hook only fires for brand-new documents (see
    // FeedLog_model's post-save comment), so edits to historical logs
    // reconcile FeedType.stockOnHand by hand: undo the old entry's effect,
    // then apply the new one. If the feed type itself changed, each feed
    // type is adjusted independently.
    const oldFeedTypeId = String(log.feedType)
    const newFeedTypeId = data.feedType
    const oldDelta = directionDelta(log.direction, log.quantity)
    const newDelta = directionDelta(data.direction, data.quantity)

    const newFeedType = await FeedType.findOne({ _id: newFeedTypeId, userId })
    if (!newFeedType) return { success: false, error: "Feed type not found on your farm." }

    if (oldFeedTypeId === newFeedTypeId) {
      const stockDelta = newDelta - oldDelta
      const stockFilter = stockDelta < 0
        ? { _id: newFeedType._id, userId, stockOnHand: { $gte: -stockDelta } }
        : { _id: newFeedType._id, userId }
      const reconciled = await FeedType.findOneAndUpdate(
        stockFilter,
        { $inc: { stockOnHand: stockDelta } },
        { new: true },
      )
      if (!reconciled) {
        return {
          success: false,
          error: `Insufficient stock. Available: ${round2(newFeedType.stockOnHand)} ${newFeedType.unit}.`,
        }
      }
    } else {
      const [oldFeedType] = await Promise.all([
        FeedType.findOne({ _id: oldFeedTypeId, userId }),
      ])
      if (oldFeedType) {
        const reverseFilter = oldDelta > 0
          ? { _id: oldFeedType._id, userId, stockOnHand: { $gte: oldDelta } }
          : { _id: oldFeedType._id, userId }
        const reversed = await FeedType.findOneAndUpdate(
          reverseFilter,
          { $inc: { stockOnHand: -oldDelta } },
          { new: true },
        )
        if (!reversed) {
          return {
            success: false,
            error: `Insufficient stock. Available: ${round2(oldFeedType.stockOnHand)} ${oldFeedType.unit}.`,
          }
        }
      }
      const newFilter = newDelta < 0
        ? { _id: newFeedType._id, userId, stockOnHand: { $gte: -newDelta } }
        : { _id: newFeedType._id, userId }
      const applied = await FeedType.findOneAndUpdate(
        newFilter,
        { $inc: { stockOnHand: newDelta } },
        { new: true },
      )
      if (!applied) {
        if (oldFeedType) {
          await FeedType.updateOne(
            { _id: oldFeedType._id, userId },
            { $inc: { stockOnHand: oldDelta } },
          )
        }
        return {
          success: false,
          error: `Insufficient stock. Available: ${round2(newFeedType.stockOnHand)} ${newFeedType.unit}.`,
        }
      }
    }

    log.feedType = newFeedType._id
    log.direction = data.direction
    log.quantity = data.quantity
    log.rabbitsFed = data.rabbitsFed || undefined
    log.cage = cage?._id ?? null
    log.date = new Date(data.date)
    log.notes = data.notes || undefined
    await log.save()

    revalidatePath("/feeds")
    revalidatePath("/dashboard")
    return { success: true }
  } catch (err) {
    return { success: false, error: describeError(err) }
  }
}

export async function deleteFeedLog(id: string): Promise<ActionResult> {
  try {
    const userId = await getAuthUserId()
    await dbConnect()

    const log = await FeedLog.findOne({ _id: id, userId })
    if (!log) return { success: false, error: "Feed log not found on your farm." }

    // Reverse this entry's effect on stock before removing it.
    const feedType = await FeedType.findOne({ _id: log.feedType, userId })
    if (feedType) {
      const delta = directionDelta(log.direction, log.quantity)
      const reverseFilter = delta < 0
        ? { _id: feedType._id, userId }
        : { _id: feedType._id, userId, stockOnHand: { $gte: delta } }
      const reversed = await FeedType.findOneAndUpdate(
        reverseFilter,
        { $inc: { stockOnHand: -delta } },
        { new: true },
      )
      if (delta > 0 && !reversed) {
        return {
          success: false,
          error: `Insufficient stock to reverse this restock. Available: ${round2(feedType.stockOnHand)} ${feedType.unit}.`,
        }
      }
    }

    await FeedLog.deleteOne({ _id: id, userId })

    revalidatePath("/feeds")
    revalidatePath("/dashboard")
    return { success: true }
  } catch (err) {
    return { success: false, error: describeError(err) }
  }
}
