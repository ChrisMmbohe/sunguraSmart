"use client"

import * as React from "react"
import {
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type TableMeta,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DataTableToolbar, type FacetedFilterConfig } from "./data-table-toolbar"
import { DataTablePagination } from "./data-table-pagination"
import { EmptyState } from "@/components/shared/page-feedback"

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  /** Row fields checked against the search box, in addition to tanstack's default. */
  searchableRowAsString: (row: TData) => string
  searchPlaceholder?: string
  facets?: FacetedFilterConfig[]
  toolbarActions?: React.ReactNode
  emptyMessage?: string
  /** Passed straight through to useReactTable's `meta` — lets cell renderers
   *  (e.g. a row-actions dropdown) call back into page-level state (open a
   *  dialog, delete a row) without column defs needing to own that state. */
  meta?: Partial<TableMeta<TData>>
  /** Fires whenever the filtered row set changes (search, facets, or the
   *  underlying data itself) — lets a summary stats bar above the table
   *  stay in sync with whatever the user is currently looking at. */
  onFilteredRowsChange?: (rows: TData[]) => void
  /** Use the refined ledger presentation for feature directories. */
  surfaceVariant?: "default" | "refined"
  /** Singular name used in the result count. */
  itemLabel?: string
  /** Optional sizing or layout class for tables with wider records. */
  tableClassName?: string
}

export function DataTable<TData, TValue>({
  columns,
  data,
  searchableRowAsString,
  searchPlaceholder,
  facets,
  toolbarActions,
  emptyMessage = "No results.",
  meta,
  onFilteredRowsChange,
  surfaceVariant = "default",
  itemLabel = "rabbit",
  tableClassName,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState({})
  const [globalFilter, setGlobalFilter] = React.useState("")

  const table = useReactTable({
    data,
    columns,
    meta: meta as TableMeta<TData> | undefined,
    state: { sorting, columnFilters, columnVisibility, rowSelection, globalFilter },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    // Search box matches against a flattened string of every field we care
    // about (tag number, name, breed, color, markings, source farm, notes…)
    // rather than just the currently-visible cell text.
    globalFilterFn: (row, _columnId, filterValue: string) => {
      const haystack = searchableRowAsString(row.original).toLowerCase()
      return haystack.includes(filterValue.toLowerCase())
    },
    initialState: { pagination: { pageSize: 20 } },
  })

  const filteredRows = table.getFilteredRowModel().rows
  React.useEffect(() => {
    onFilteredRowsChange?.(filteredRows.map((r) => r.original))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredRows])

  return (
    <div className="flex min-w-0 w-full flex-col gap-3">
      <div
        className={
          surfaceVariant === "refined"
            ? "rounded-2xl border border-border bg-card px-3 py-3 sm:px-4"
            : "shadow-2xl dark:shadow-muted transition-shadow duration-300"
        }
      >
      <DataTableToolbar
        table={table}
        searchValue={globalFilter}
        onSearchChange={setGlobalFilter}
        searchPlaceholder={searchPlaceholder}
        facets={facets}
        actions={toolbarActions}
        variant={surfaceVariant}
      />
      </div>
      <div
        className={
          surfaceVariant === "refined"
            ? "overflow-x-auto rounded-2xl border border-border bg-card"
            : "rounded-md border shadow-2xl transition-shadow duration-300 dark:shadow-muted"
        }
      >
        <Table className={tableClassName}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className={
                  surfaceVariant === "refined"
                    ? "bg-muted/40 hover:bg-muted/40"
                    : undefined
                }
              >
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={
                      surfaceVariant === "refined"
                        ? "h-11 text-[0.6875rem] uppercase tracking-[0.1em] text-muted-foreground"
                        : undefined
                    }
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className={surfaceVariant === "refined" ? "[&>td]:py-3 hover:bg-muted/30" : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="p-0">
                  {data.length === 0 ? (
                    <EmptyState title="No records yet" description={emptyMessage} />
                  ) : (
                    <EmptyState
                      title="No matching records"
                      description="Try changing or clearing your search and filters."
                    />
                  )}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination table={table} itemLabel={itemLabel} />
    </div>
  )
}
