import { z } from "zod"
import { FeedCategory, FeedUnit } from "@/types/enums"

export type FeedLogDirection = "restock" | "consumption"

export interface SelectOption {
  value: string
  label: string
}

// ---------------------------------------------------------------------------
// FeedType — inventory row
// ---------------------------------------------------------------------------

export interface FeedTypeRowData {
  id: string
  name: string
  category: FeedCategory
  unit: FeedUnit
  stockOnHand: number
  reorderThreshold: number
  costPerUnit?: number
  consumptionRatePerRabbit: number
  consumptionPeriodDays: number
  /** stockOnHand <= reorderThreshold, mirrors FeedType.lowStock's $expr. */
  isLowStock: boolean
  /** stockOnHand * costPerUnit, 0 if no cost is set. */
  stockValue: number
  /** Projected from consumptionRatePerRabbit/consumptionPeriodDays against
   *  the farm's active rabbit count. Null when the rate is 0 (can't burn down). */
  daysOfStockRemaining: number | null
  createdAt: string
  updatedAt: string
}

// ---------------------------------------------------------------------------
// FeedLog — ledger row
// ---------------------------------------------------------------------------

export interface FeedLogRowData {
  id: string
  date: string // ISO
  feedTypeId: string
  feedTypeLabel: string
  category: FeedCategory
  unit: FeedUnit
  direction: FeedLogDirection
  quantity: number
  rabbitsFed?: number
  cageId?: string
  cageLabel?: string
  /** quantity * feedType.costPerUnit, restocks only, undefined if no cost is set. */
  costImpact?: number
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface FeedFormOptions {
  feedTypes: SelectOption[]
  cages: SelectOption[]
}

// ---------------------------------------------------------------------------
// Analytics
// ---------------------------------------------------------------------------

export interface MonthlyQuantityPoint {
  month: string // e.g. "Feb"
  value: number
}

export interface CategoryQuantity {
  category: FeedCategory
  unit: FeedUnit
  total: number
}

export interface LowStockItem {
  id: string
  name: string
  category: FeedCategory
  unit: FeedUnit
  stockOnHand: number
  reorderThreshold: number
}

export interface FeedAnalyticsSummary {
  totalFeedTypes: number
  lowStockCount: number
  totalStockValue: number
  logsThisMonth: number
  feedEfficiency: {
    pelletsGramsPerRabbitPerDay: number
    activeRabbitCount: number
    totalPelletsConsumedKg: number
  }
  pelletsConsumptionTrend: MonthlyQuantityPoint[] // trailing 6 months, kg
  feedSpendTrend: MonthlyQuantityPoint[] // trailing 6 months, currency
  consumptionByCategory: CategoryQuantity[] // trailing 90 days, grouped by (category, unit)
  lowStockItems: LowStockItem[]
}

// ---------------------------------------------------------------------------
// FeedType form
// ---------------------------------------------------------------------------

const nonNegativeNumericInput = (message: string) =>
  z.string().trim().min(1, "Enter a number").refine(
    (value) => Number.isFinite(Number(value)) && Number(value) >= 0,
    message,
  )

export const feedTypeFormInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  category: z.nativeEnum(FeedCategory),
  unit: z.nativeEnum(FeedUnit),
  stockOnHand: nonNegativeNumericInput("Stock can't be negative"),
  reorderThreshold: nonNegativeNumericInput("Threshold can't be negative"),
  costPerUnit: nonNegativeNumericInput("Cost can't be negative"),
  consumptionRatePerRabbit: nonNegativeNumericInput("Rate can't be negative"),
  consumptionPeriodDays: z.string().trim().min(1, "Enter a number").refine(
    (value) => Number.isFinite(Number(value)) && Number(value) >= 1,
    "Must be at least 1 day",
  ),
})

export const feedTypeFormSchema = feedTypeFormInputSchema.transform((values) => ({
  ...values,
  stockOnHand: Number(values.stockOnHand),
  reorderThreshold: Number(values.reorderThreshold),
  costPerUnit: Number(values.costPerUnit),
  consumptionRatePerRabbit: Number(values.consumptionRatePerRabbit),
  consumptionPeriodDays: Number(values.consumptionPeriodDays),
}))

export const feedTypeFormPayloadSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  category: z.nativeEnum(FeedCategory),
  unit: z.nativeEnum(FeedUnit),
  stockOnHand: z.number().finite().nonnegative("Stock can't be negative"),
  reorderThreshold: z.number().finite().nonnegative("Threshold can't be negative"),
  costPerUnit: z.number().finite().nonnegative("Cost can't be negative"),
  consumptionRatePerRabbit: z.number().finite().nonnegative("Rate can't be negative"),
  consumptionPeriodDays: z.number().finite().min(1, "Must be at least 1 day"),
})

export type FeedTypeFormInput = z.input<typeof feedTypeFormInputSchema>
export type FeedTypeFormValues = z.output<typeof feedTypeFormPayloadSchema>

// ---------------------------------------------------------------------------
// FeedLog form
// ---------------------------------------------------------------------------

const optionalNumericInput = z
  .string()
  .trim()
  .optional()
  .refine(
    (value) => value === undefined || value === "" || (
      Number.isFinite(Number(value)) && Number(value) >= 0
    ),
    "Enter a valid non-negative number",
  )

export const feedLogFormInputSchema = z.object({
  feedType: z.string().min(1, "Select a feed type"),
  direction: z.enum(["restock", "consumption"]),
  quantity: z
    .string()
    .trim()
    .min(1, "Enter a quantity")
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) > 0,
      "Enter a quantity greater than 0",
    ),
  rabbitsFed: optionalNumericInput,
  cage: z.string().optional().or(z.literal("")),
  date: z.string().min(1, "Date is required"),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  /** Restock-only: also create a linked Expense (category FEED) using
   *  quantity * feedType.costPerUnit as the amount. */
  recordExpense: z.boolean().optional(),
  vendor: z.string().trim().max(120).optional().or(z.literal("")),
})

export const feedLogFormSchema = feedLogFormInputSchema.transform((values) => ({
  ...values,
  quantity: Number(values.quantity),
  rabbitsFed: values.rabbitsFed === undefined || values.rabbitsFed === ""
    ? undefined
    : Number(values.rabbitsFed),
}))

/** Numeric contract accepted by the server action after React Hook Form submission. */
export const feedLogFormPayloadSchema = z.object({
  feedType: z.string().min(1, "Select a feed type"),
  direction: z.enum(["restock", "consumption"]),
  quantity: z.number().finite().positive("Enter a quantity greater than 0"),
  rabbitsFed: z.number().finite().nonnegative().optional(),
  cage: z.string().optional().or(z.literal("")),
  date: z.string().min(1, "Date is required"),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  recordExpense: z.boolean().optional(),
  vendor: z.string().trim().max(120).optional().or(z.literal("")),
})

export type FeedLogFormInput = z.input<typeof feedLogFormInputSchema>
export type FeedLogFormValues = z.output<typeof feedLogFormPayloadSchema>
