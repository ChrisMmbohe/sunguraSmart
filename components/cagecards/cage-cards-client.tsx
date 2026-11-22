"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Plus, Search, Warehouse } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CageStatus, CageType } from "@/types/enums"
import { CageCard } from "@/components/cagecards/cage-card"
import { CageCardsSummaryStats } from "@/components/cagecards/cage-cards-summary-stats"
import { CageFormDialog } from "@/components/cagecards/cage-form-dialog"
import { DeleteCageDialog } from "@/components/cagecards/delete-cage-dialog"
import { CageOccupantsDialog } from "@/components/cagecards/cage-occupants-dialog"
import { CagePrintDialog } from "@/components/cagecards/cage-print-dialog"
import type { CageCardData, CageSummary } from "@/app/cagecards/types"

const ALL = "__all__"

export function CageCardsClient({ cages, summary }: { cages: CageCardData[]; summary: CageSummary }) {
  const router = useRouter()

  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState(ALL)
  const [typeFilter, setTypeFilter] = React.useState(ALL)

  const [formOpen, setFormOpen] = React.useState(false)
  const [editingCage, setEditingCage] = React.useState<CageCardData | undefined>(undefined)

  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<CageCardData | null>(null)

  const [occupantsOpen, setOccupantsOpen] = React.useState(false)
  const [occupantsCage, setOccupantsCage] = React.useState<CageCardData | null>(null)

  const [printOpen, setPrintOpen] = React.useState(false)
  const [printCage, setPrintCage] = React.useState<CageCardData | null>(null)

  function refresh() {
    router.refresh()
  }

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return cages.filter((c) => {
      if (statusFilter !== ALL && c.status !== statusFilter) return false
      if (typeFilter !== ALL && c.type !== typeFilter) return false
      if (q) {
        const haystack = [c.label, c.location, c.notes].filter(Boolean).join(" ").toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [cages, search, statusFilter, typeFilter])

  return (
    <>
      <CageCardsSummaryStats summary={summary} />

      <section aria-labelledby="cage-register-title" className="min-w-0">
        <header className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Housing register</p>
            <h2
              id="cage-register-title"
              className="mt-1 font-display text-xl font-semibold tracking-tight text-foreground"
            >
              Every cage, in its place
            </h2>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              {filtered.length} of {cages.length} {cages.length === 1 ? "cage" : "cages"}
              {search.trim() || statusFilter !== ALL || typeFilter !== ALL ? " shown" : " on your farm"}
            </p>
          </div>
          <Button
            className="w-full sm:w-auto"
            onClick={() => {
              setEditingCage(undefined)
              setFormOpen(true)
            }}
          >
            <Plus className="size-4" />
            Add a cage
          </Button>
        </header>

        <div className="mb-5 grid gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_160px_160px] sm:p-4">
          <div className="relative min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search cages"
              placeholder="Search label, location, or notes"
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-10 w-full">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {Object.values(CageStatus).map((s) => (
                <SelectItem key={s} value={s} className="capitalize">
                  {s.replace(/_/g, " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-10 w-full">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All types</SelectItem>
              {Object.values(CageType).map((t) => (
                <SelectItem key={t} value={t} className="capitalize">
                  {t.replace(/_/g, " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
            <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Warehouse className="size-5" />
            </div>
            <p className="mt-4 font-display text-base font-semibold text-foreground">
              {cages.length === 0 ? "Your housing register is ready" : "No cages found"}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-5 text-muted-foreground">
              {cages.length === 0
                ? "Add your first cage to track its capacity, location, and rabbit assignments."
                : "Try another search or clear a filter to see more cages."}
            </p>
            {cages.length === 0 && (
              <Button
                className="mt-5"
                onClick={() => {
                  setEditingCage(undefined)
                  setFormOpen(true)
                }}
              >
                <Plus className="size-4" />
                Add your first cage
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filtered.map((cage) => (
              <CageCard
                key={cage.id}
                cage={cage}
                onEdit={() => {
                  setEditingCage(cage)
                  setFormOpen(true)
                }}
                onDelete={() => {
                  setDeleteTarget(cage)
                  setDeleteOpen(true)
                }}
                onManageOccupants={() => {
                  setOccupantsCage(cage)
                  setOccupantsOpen(true)
                }}
                onPrint={() => {
                  setPrintCage(cage)
                  setPrintOpen(true)
                }}
              />
            ))}
          </div>
        )}
      </section>

      <CageFormDialog open={formOpen} onOpenChange={setFormOpen} cage={editingCage} onSaved={refresh} />
      <DeleteCageDialog open={deleteOpen} onOpenChange={setDeleteOpen} cage={deleteTarget} onDeleted={refresh} />
      <CageOccupantsDialog
        open={occupantsOpen}
        onOpenChange={setOccupantsOpen}
        cage={occupantsCage}
        onChanged={refresh}
      />
      <CagePrintDialog open={printOpen} onOpenChange={setPrintOpen} cage={printCage} />
    </>
  )
}
