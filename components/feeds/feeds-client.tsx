"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Plus, PackagePlus, ArrowUpCircle, ArrowDownCircle, AlertTriangle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DataTable } from "@/components/data-table/data-table"
import { feedLogColumns } from "@/app/feeds/columns"
import { feedTypeColumns } from "@/app/feeds/feedtype-columns"
import { FeedLogFormDialog } from "@/components/feeds/feed-log-form-dialog"
import { FeedTypeFormDialog } from "@/components/feeds/feed-type-form-dialog"
import { DeleteFeedLogDialog } from "@/components/feeds/delete-feed-log-dialog"
import { DeleteFeedTypeDialog } from "@/components/feeds/delete-feed-type-dialog"
import { FeedsAnalytics, FeedsSummaryStats } from "@/components/feeds/feeds-summary-stats"
import { CurrencyProvider } from "@/components/providers/currency-provider"
import { FeedCategory } from "@/types/enums"
import type {
  FeedLogRowData,
  FeedTypeRowData,
  FeedFormOptions,
  FeedAnalyticsSummary,
  FeedLogDirection,
} from "@/app/feeds/types"
import type { FacetedFilterConfig } from "@/components/data-table/data-table-toolbar"

function toTitleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

export function FeedsClient({
  initialLogs,
  initialFeedTypes,
  options,
  analytics,
  currency,
}: {
  initialLogs: FeedLogRowData[]
  initialFeedTypes: FeedTypeRowData[]
  options: FeedFormOptions
  analytics: FeedAnalyticsSummary
  currency: string
}) {
  const router = useRouter()

  const [logFormOpen, setLogFormOpen] = React.useState(false)
  const [editingLog, setEditingLog] = React.useState<FeedLogRowData | null>(null)
  const [logDefaultDirection, setLogDefaultDirection] = React.useState<FeedLogDirection>("restock")

  const [feedTypeFormOpen, setFeedTypeFormOpen] = React.useState(false)
  const [editingFeedType, setEditingFeedType] = React.useState<FeedTypeRowData | null>(null)

  const [deleteLogOpen, setDeleteLogOpen] = React.useState(false)
  const [deleteLogTarget, setDeleteLogTarget] = React.useState<FeedLogRowData | null>(null)

  const [deleteFeedTypeOpen, setDeleteFeedTypeOpen] = React.useState(false)
  const [deleteFeedTypeTarget, setDeleteFeedTypeTarget] = React.useState<FeedTypeRowData | null>(null)

  function refresh() {
    router.refresh()
  }

  function openCreateLog(direction: FeedLogDirection) {
    setEditingLog(null)
    setLogDefaultDirection(direction)
    setLogFormOpen(true)
  }

  function openEditLog(row: FeedLogRowData) {
    setEditingLog(row)
    setLogDefaultDirection(row.direction)
    setLogFormOpen(true)
  }

  function openCreateFeedType() {
    setEditingFeedType(null)
    setFeedTypeFormOpen(true)
  }

  function openEditFeedType(row: FeedTypeRowData) {
    setEditingFeedType(row)
    setFeedTypeFormOpen(true)
  }

  const logCategoryFacetOptions = React.useMemo(() => {
    const labels = new Set<string>()
    for (const log of initialLogs) labels.add(log.category)
    return Array.from(labels)
      .sort()
      .map((c) => ({ label: toTitleCase(c), value: c }))
  }, [initialLogs])

  const logFacets: FacetedFilterConfig[] = React.useMemo(
    () => [
      {
        columnId: "direction",
        title: "Direction",
        options: [
          { label: "Restock", value: "restock" },
          { label: "Consumption", value: "consumption" },
        ],
      },
      { columnId: "category", title: "Category", options: logCategoryFacetOptions },
    ],
    [logCategoryFacetOptions]
  )

  const feedTypeFacets: FacetedFilterConfig[] = React.useMemo(
    () => [
      {
        columnId: "category",
        title: "Category",
        options: Object.values(FeedCategory).map((c) => ({ label: toTitleCase(c), value: c })),
      },
      {
        columnId: "isLowStock",
        title: "Status",
        options: [
          { label: "Low stock", value: "low" },
          { label: "OK", value: "ok" },
        ],
      },
    ],
    []
  )

  return (
    <CurrencyProvider currency={currency}>
      <section aria-labelledby="feed-summary-heading" className="space-y-4">
        <div>
          <p className="eyebrow">Stock position</p>
          <h2 id="feed-summary-heading" className="mt-1 font-display text-xl font-semibold tracking-tight">
            At a glance
          </h2>
        </div>
        <FeedsSummaryStats analytics={analytics} />
      </section>

      {analytics.lowStockItems.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {analytics.lowStockItems.length} feed type{analytics.lowStockItems.length === 1 ? "" : "s"} need
              {analytics.lowStockItems.length === 1 ? "s" : ""} a restock
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {analytics.lowStockItems.map((item) => (
                <li
                  key={item.id}
                  className="rounded-full border border-amber-700/15 bg-background/70 px-2.5 py-1 text-xs tabular-nums dark:border-amber-300/20"
                >
                  {item.name} · {item.stockOnHand} {item.unit}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <section aria-labelledby="feed-records-heading" className="space-y-4">
        <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Stock &amp; activity</p>
            <h2 id="feed-records-heading" className="mt-1 font-display text-xl font-semibold tracking-tight">
              Feed records
            </h2>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="size-4" />
                Add to feed records
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={openCreateFeedType}>
                <PackagePlus className="mr-2 size-4 text-primary" />
                New feed type
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openCreateLog("restock")}>
                <ArrowUpCircle className="mr-2 size-4 text-emerald-600" />
                Log a restock
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openCreateLog("consumption")}>
                <ArrowDownCircle className="mr-2 size-4 text-amber-600" />
                Log consumption
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <Tabs defaultValue="inventory" className="gap-4">
          <TabsList className="grid h-10 w-full grid-cols-2 rounded-xl bg-muted/70 p-1 sm:inline-grid sm:w-auto">
            <TabsTrigger value="inventory" className="px-5">Inventory</TabsTrigger>
            <TabsTrigger value="log" className="px-5">Activity log</TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="mt-0">
            <DataTable
              columns={feedTypeColumns}
              data={initialFeedTypes}
              searchPlaceholder="Search feed types…"
              searchableRowAsString={(r) => [r.name, r.category, r.unit].filter(Boolean).join(" ")}
              facets={feedTypeFacets}
              emptyMessage="No feed types yet — add your first one to start tracking stock."
              surfaceVariant="refined"
              itemLabel="feed type"
              meta={{
                onEditFeedType: openEditFeedType,
                onDeleteFeedType: (row) => {
                  setDeleteFeedTypeTarget(row)
                  setDeleteFeedTypeOpen(true)
                },
              }}
            />
          </TabsContent>

          <TabsContent value="log" className="mt-0">
            <DataTable
              columns={feedLogColumns}
              data={initialLogs}
              searchPlaceholder="Search feed type, category, cage, notes…"
              searchableRowAsString={(r) =>
                [r.feedTypeLabel, r.category, r.cageLabel, r.notes, r.direction].filter(Boolean).join(" ")
              }
              facets={logFacets}
              emptyMessage="No feed logs yet — record a restock or consumption entry to get started."
              surfaceVariant="refined"
              itemLabel="feed entry"
              meta={{
                onEditLog: openEditLog,
                onDeleteLog: (row) => {
                  setDeleteLogTarget(row)
                  setDeleteLogOpen(true)
                },
              }}
            />
          </TabsContent>
        </Tabs>
      </section>

      <FeedsAnalytics analytics={analytics} />

      <FeedLogFormDialog
        open={logFormOpen}
        onOpenChange={setLogFormOpen}
        options={options}
        log={editingLog}
        defaultDirection={logDefaultDirection}
        onSaved={refresh}
      />

      <FeedTypeFormDialog
        open={feedTypeFormOpen}
        onOpenChange={setFeedTypeFormOpen}
        feedType={editingFeedType}
        onSaved={refresh}
      />

      <DeleteFeedLogDialog
        open={deleteLogOpen}
        onOpenChange={setDeleteLogOpen}
        log={deleteLogTarget}
        onDeleted={refresh}
      />

      <DeleteFeedTypeDialog
        open={deleteFeedTypeOpen}
        onOpenChange={setDeleteFeedTypeOpen}
        feedType={deleteFeedTypeTarget}
        onDeleted={refresh}
      />
    </CurrencyProvider>
  )
}
