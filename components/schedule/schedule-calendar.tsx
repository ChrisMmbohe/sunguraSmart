"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { ScheduleTableData, ScheduleUrgency } from "@/app/schedule/types"

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

const dotStyles: Record<ScheduleUrgency, string> = {
  Overdue: "bg-red-500",
  "Due today": "bg-orange-500",
  "Due this week": "bg-amber-500",
  Upcoming: "bg-blue-500",
  Completed: "bg-emerald-500",
  Missed: "bg-neutral-400",
  Cancelled: "bg-neutral-300",
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function buildMonthGrid(monthAnchor: Date): Date[] {
  const first = startOfMonth(monthAnchor)
  const gridStart = new Date(first)
  gridStart.setDate(first.getDate() - first.getDay()) // back up to the preceding Sunday

  const days: Date[] = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    days.push(d)
  }
  return days
}

export function ScheduleCalendar({
  items,
  onDayClick,
  onEventClick,
}: {
  items: ScheduleTableData[]
  onDayClick: (date: Date) => void
  onEventClick: (item: ScheduleTableData) => void
}) {
  const [monthAnchor, setMonthAnchor] = React.useState(() => startOfMonth(new Date()))
  const today = new Date()

  const days = React.useMemo(() => buildMonthGrid(monthAnchor), [monthAnchor])

  const itemsByDay = React.useMemo(() => {
    const map = new Map<string, ScheduleTableData[]>()
    for (const item of items) {
      const d = new Date(item.dueDate)
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      const list = map.get(key) ?? []
      list.push(item)
      map.set(key, list)
    }
    return map
  }, [items])

  function keyFor(d: Date) {
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="font-display text-base font-semibold tracking-tight sm:text-lg">
          {monthAnchor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMonthAnchor(startOfMonth(new Date()))}
            className="h-7 px-2 text-xs"
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => setMonthAnchor((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => setMonthAnchor((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
            aria-label="Next month"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[700px]">
          <div className="grid grid-cols-7 border-b border-border bg-muted/30 text-center text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-muted-foreground">
            {WEEKDAY_LABELS.map((w) => (
              <div key={w} className="py-2.5">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {days.map((day) => {
              const inMonth = day.getMonth() === monthAnchor.getMonth()
              const dayItems = itemsByDay.get(keyFor(day)) ?? []
              const visible = dayItems.slice(0, 3)
              const overflow = dayItems.length - visible.length

              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "group relative flex min-h-28 flex-col gap-1 border-b border-r border-border p-2 last:border-r-0",
                    !inMonth && "bg-muted/20"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                        isSameDay(day, today) && "bg-primary font-semibold text-primary-foreground",
                        !inMonth && "text-muted-foreground"
                      )}
                    >
                      {day.getDate()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDayClick(day)}
                      className="flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100"
                      aria-label={`Add schedule item on ${day.toLocaleDateString()}`}
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-col gap-1">
                    {visible.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onEventClick(item)}
                        className="flex min-w-0 flex-col gap-0.5 rounded-md border border-transparent px-1.5 py-1 text-left transition-colors hover:border-border hover:bg-card"
                        title={item.title}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className={cn("size-1.5 shrink-0 rounded-full", dotStyles[item.urgency])} />
                          <span className="truncate text-[11px] font-medium leading-4">{item.title}</span>
                        </span>
                        {item.rabbitLabel && (
                          <span className="truncate pl-3 text-[10px] leading-3 text-muted-foreground">
                            {item.rabbitLabel}
                          </span>
                        )}
                      </button>
                    ))}
                    {overflow > 0 && (
                      <Badge variant="secondary" className="w-fit px-1.5 py-0 text-[10px]">
                        +{overflow} more
                      </Badge>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
