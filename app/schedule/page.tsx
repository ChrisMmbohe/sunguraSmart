import type { CSSProperties } from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

import { getScheduleForTable, getScheduleFormOptions, getScheduleAnalytics } from "@/lib/schedule-data-fetcher"
import { ScheduleClient } from "@/components/schedule/schedule-client"
import { PageErrorState } from "@/components/shared/page-feedback"

export default async function Page() {
  let data: Awaited<ReturnType<typeof getScheduleForTable>> = []
  let options: Awaited<ReturnType<typeof getScheduleFormOptions>> = { rabbits: [] }
  let analytics: Awaited<ReturnType<typeof getScheduleAnalytics>> = {
    totalPending: 0,
    overdueCount: 0,
    dueTodayCount: 0,
    dueThisWeekCount: 0,
    completedThisMonthCount: 0,
    completionRatePct: null,
    byType: [],
  }
  let error: string | null = null

  try {
    ;[data, options, analytics] = await Promise.all([
      getScheduleForTable(),
      getScheduleFormOptions(),
      getScheduleAnalytics(),
    ])
  } catch {
    error = "We could not load this page. Please try again."
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 56)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as CSSProperties
      }
    >
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <SiteHeader />
          <main className="mx-auto flex min-w-0 w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
            <header className="border-b border-border pb-6">
              <p className="eyebrow flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" />
                Farm planner
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                Schedule
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                Keep health checks, feeding, breeding follow-ups, and farm tasks on track.
            </p>
            </header>

          {error ? (
            <PageErrorState description={error} />
          ) : (
            <ScheduleClient initialData={data} options={options} analytics={analytics} />
          )}
          </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
