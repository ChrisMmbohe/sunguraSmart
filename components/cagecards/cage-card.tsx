"use client"

import { MoreHorizontal, MapPin, Pencil, Trash2, Users, Printer, Warehouse, ArrowUpRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CageStatus } from "@/types/enums"
import type { CageCardData } from "@/app/cagecards/types"

const statusStyles: Partial<Record<CageStatus, string>> = {
  [CageStatus.OCCUPIED]: "bg-primary/10 text-primary",
  [CageStatus.EMPTY]: "bg-muted text-muted-foreground",
}
const fallbackStatusStyle = "bg-accent/15 text-accent"

export function CageCard({
  cage,
  onEdit,
  onDelete,
  onManageOccupants,
  onPrint,
}: {
  cage: CageCardData
  onEdit: () => void
  onDelete: () => void
  onManageOccupants: () => void
  onPrint: () => void
}) {
  const occupancy = cage.capacity > 0 ? Math.min((cage.occupantCount / cage.capacity) * 100, 100) : 0

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/40">
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
              <Warehouse className="size-5" />
            </div>
            <div className="min-w-0 pt-0.5">
              <p className="eyebrow truncate text-[10px]">{cage.type.replace(/_/g, " ")}</p>
              <h3 className="mt-1 truncate font-display text-lg font-semibold leading-tight tracking-tight text-foreground">
                {cage.label}
              </h3>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="-mr-2 -mt-2 size-9 shrink-0 text-muted-foreground">
                <MoreHorizontal className="size-4" />
                <span className="sr-only">Actions for {cage.label}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[180px]">
              <DropdownMenuItem onClick={onManageOccupants}>
                <Users className="mr-2 size-3.5" />
                Manage occupants
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onPrint}>
                <Printer className="mr-2 size-3.5" />
                Print card
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onEdit}>
                <Pencil className="mr-2 size-3.5" />
                Edit cage
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
                <Trash2 className="mr-2 size-3.5" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {cage.location && (
          <p className="mt-3 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{cage.location}</span>
          </p>
        )}

        <div className="mt-5 rounded-xl bg-muted/60 px-3.5 py-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="eyebrow text-[10px]">Current occupancy</p>
              <p className="mt-1 font-display text-2xl font-semibold leading-none tabular-nums text-foreground">
                {cage.occupantCount}
                <span className="ml-1 text-sm font-medium text-muted-foreground">/ {cage.capacity}</span>
              </p>
            </div>
            <Badge variant="secondary" className={`shrink-0 capitalize ${statusStyles[cage.status] ?? fallbackStatusStyle}`}>
              {cage.status.replace(/_/g, " ")}
            </Badge>
          </div>
          <div
            role="progressbar"
            aria-label={`${cage.occupantCount} of ${cage.capacity} spaces occupied`}
            aria-valuemin={0}
            aria-valuemax={cage.capacity}
            aria-valuenow={Math.min(cage.occupantCount, cage.capacity)}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-border/70"
          >
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${occupancy}%` }} />
          </div>
          <p className="mt-2 text-xs leading-4 text-muted-foreground">
            {cage.occupantCount === 0
              ? "Ready for rabbit assignments"
              : cage.isFull
                ? "At capacity"
                : `${cage.capacity - cage.occupantCount} ${cage.capacity - cage.occupantCount === 1 ? "space" : "spaces"} available`}
          </p>
        </div>

        {cage.notes && (
          <p className="mt-3 line-clamp-2 text-xs leading-5 text-muted-foreground">{cage.notes}</p>
        )}
      </div>

      <button
        type="button"
        onClick={onManageOccupants}
        className="flex min-h-11 items-center justify-between border-t border-border px-4 text-left text-sm font-medium text-primary transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
      >
        <span className="flex items-center gap-2">
          <Users className="size-4" />
          {cage.occupantCount === 0 ? "Assign a rabbit" : "View occupants"}
        </span>
        <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </button>
    </article>
  )
}
