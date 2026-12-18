"use client"

import * as React from "react"
import { useForm, useFieldArray, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { FormDialogHeader } from "@/components/shared/form-dialog-header"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { createSale, updateSale } from "@/app/finances/actions"
import { saleFormSchema, type SaleFormValues, type FinanceFormOptions, type SaleDetailData } from "@/app/finances/types"
import { SaleItemType, PaymentMethod } from "@/types/enums"
import { useCurrency } from "@/components/providers/currency-provider"

function toTitleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

function toDateInputValue(iso?: string): string {
  if (!iso) return new Date().toISOString().slice(0, 10)
  return new Date(iso).toISOString().slice(0, 10)
}

const NO_RABBIT = "__no_rabbit__"

const emptyItem = { itemType: SaleItemType.LIVE_RABBIT, rabbit: "", description: "", quantity: 1, unitPrice: 0 }

export function SaleFormDialog({
  open,
  onOpenChange,
  options,
  saleId,
  detail,
  loading,
  defaultDate,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  options: FinanceFormOptions
  saleId?: string
  detail?: SaleDetailData | null
  loading?: boolean
  defaultDate?: Date
  onSaved: () => void
}) {
  const isEditing = !!saleId
  const [submitting, setSubmitting] = React.useState(false)
  const [formError, setFormError] = React.useState<string | null>(null)
  const { format } = useCurrency()

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<
    z.input<typeof saleFormSchema>,
    unknown,
    z.output<typeof saleFormSchema>
  >({
    resolver: zodResolver(saleFormSchema),
    defaultValues: {
      buyerName: "",
      buyerContact: "",
      items: [emptyItem],
      paymentMethod: PaymentMethod.CASH,
      date: toDateInputValue(defaultDate?.toISOString()),
      notes: "",
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: "items" })

  React.useEffect(() => {
    if (!open) return
    setFormError(null)
    if (detail) {
      reset({
        buyerName: detail.buyerName,
        buyerContact: detail.buyerContact ?? "",
        items: detail.items.map((i) => ({ ...i, rabbit: i.rabbit || "" })),
        paymentMethod: detail.paymentMethod,
        date: toDateInputValue(detail.date),
        notes: detail.notes ?? "",
      })
    } else if (!isEditing) {
      reset({
        buyerName: "",
        buyerContact: "",
        items: [emptyItem],
        paymentMethod: PaymentMethod.CASH,
        date: toDateInputValue(defaultDate?.toISOString()),
        notes: "",
      })
    }
  }, [open, detail, isEditing, defaultDate, reset])

  const items = useWatch({ control, name: "items" }) ?? []
  const paymentMethod = useWatch({ control, name: "paymentMethod" })
  const total = items.reduce((sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0)

  async function onSubmit(values: SaleFormValues) {
    setSubmitting(true)
    setFormError(null)

    const payload: SaleFormValues = {
      ...values,
      items: values.items.map((i) => ({ ...i, rabbit: i.rabbit === NO_RABBIT ? "" : i.rabbit })),
    }

    const result = isEditing ? await updateSale(saleId!, payload) : await createSale(payload)

    setSubmitting(false)
    if (result.success) {
      onOpenChange(false)
      onSaved()
    } else {
      setFormError(result.error ?? "Something went wrong.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] overflow-y-auto p-4 sm:max-h-[calc(100dvh-2rem)] sm:max-w-2xl sm:p-6">
        <FormDialogHeader
          section="Farm ledger · income"
          title={isEditing ? "Edit sale" : "Log a sale"}
          description={isEditing ? "Update the buyer, items, or amounts." : "Record a sale of rabbits, meat, fur, or manure."}
        />
        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Loading sale…</p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5">
            <section className="grid gap-4 rounded-xl border border-border/70 bg-muted/20 p-4">
              <div>
                <h3 className="text-sm font-semibold">Buyer &amp; payment</h3>
                <p className="mt-1 text-xs text-muted-foreground">Capture who bought from the farm and how the sale was paid.</p>
              </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="buyerName">Buyer name</Label>
                <Input id="buyerName" placeholder="e.g. James Otieno" {...register("buyerName")} />
                {errors.buyerName && <p className="text-xs text-red-600">{errors.buyerName.message}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="buyerContact">Buyer contact</Label>
                <Input id="buyerContact" placeholder="Phone or email" {...register("buyerContact")} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="date">Date</Label>
                <Input id="date" type="date" {...register("date")} />
                {errors.date && <p className="text-xs text-red-600">{errors.date.message}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label>Payment method</Label>
                <Select value={paymentMethod} onValueChange={(v) => setValue("paymentMethod", v as PaymentMethod)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(PaymentMethod).map((p) => (
                      <SelectItem key={p} value={p}>
                        {toTitleCase(p)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            </section>

            <section className="grid gap-3 rounded-xl border border-border/70 bg-muted/20 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Items sold</h3>
                  <p className="mt-1 text-xs text-muted-foreground">Add each product or rabbit included in this sale.</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => append(emptyItem)}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Add item
                </Button>
              </div>

              <div className="grid gap-3">
                {fields.map((field, index) => {
                  const itemType = items[index]?.itemType
                  const rabbitValue = items[index]?.rabbit

                  return (
                    <div key={field.id} className="grid grid-cols-1 items-start gap-3 rounded-lg border border-border/70 bg-background/60 p-3 sm:grid-cols-12 sm:gap-2">
                      <div className="grid gap-1.5 sm:col-span-3">
                        <Label className="text-xs text-muted-foreground">Item type</Label>
                        <Select
                          value={itemType}
                          onValueChange={(v) => setValue(`items.${index}.itemType`, v as SaleItemType)}
                        >
                          <SelectTrigger className="h-9 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.values(SaleItemType).map((t) => (
                              <SelectItem key={t} value={t} className="text-xs">
                                {toTitleCase(t)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {itemType === SaleItemType.LIVE_RABBIT ? (
                        <div className="grid gap-1.5 sm:col-span-4">
                          <Label className="text-xs text-muted-foreground">Rabbit</Label>
                          <Select
                            value={rabbitValue || NO_RABBIT}
                            onValueChange={(v) => setValue(`items.${index}.rabbit`, v)}
                          >
                            <SelectTrigger className="h-9 text-sm">
                              <SelectValue placeholder="Select rabbit" />
                            </SelectTrigger>
                            <SelectContent>
                              {options.rabbits.map((r) => (
                                <SelectItem key={r.value} value={r.value}>
                                  {r.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {errors.items?.[index]?.rabbit && (
                            <p className="text-[10px] text-red-600">{errors.items[index]?.rabbit?.message}</p>
                          )}
                        </div>
                      ) : (
                        <div className="grid gap-1.5 sm:col-span-4">
                          <Label className="text-xs text-muted-foreground">Description</Label>
                          <Input
                            className="h-9"
                            placeholder="Description"
                            {...register(`items.${index}.description`)}
                          />
                        </div>
                      )}

                      <div className="grid gap-1.5 sm:col-span-2">
                        <Label className="text-xs text-muted-foreground">Quantity</Label>
                        <Input
                          className="h-9"
                          type="number"
                          min={1}
                          placeholder="Qty"
                          {...register(`items.${index}.quantity`)}
                        />
                      </div>
                      <div className="grid gap-1.5 sm:col-span-2">
                        <Label className="text-xs text-muted-foreground">Unit price</Label>
                        <Input
                          className="h-9"
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder="Unit price"
                          {...register(`items.${index}.unitPrice`)}
                        />
                      </div>
                      <div className="flex justify-end sm:col-span-1 sm:pt-5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Remove sale item ${index + 1}`}
                          disabled={fields.length === 1}
                          onClick={() => remove(index)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
              {errors.items?.root && <p className="text-xs text-red-600">{errors.items.root.message}</p>}
            </section>

            <div className="flex items-center justify-end gap-2 border-t pt-3 text-sm">
              <span className="text-muted-foreground">Total</span>
              <span className="text-base font-semibold">{format(total)}</span>
            </div>

            <div className="grid gap-1.5 rounded-xl border border-border/70 bg-muted/20 p-4">
              <Label htmlFor="sale-notes">Notes</Label>
              <Textarea id="sale-notes" rows={2} placeholder="Optional details…" {...register("notes")} />
            </div>

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving…" : isEditing ? "Save changes" : "Log sale"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
