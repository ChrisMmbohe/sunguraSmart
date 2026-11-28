import type { CSSProperties } from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AlertTriangle } from "lucide-react"

import {
  getHealthRecordsForTable,
  getHealthFormOptions,
  getHealthAnalytics,
  getDiseasesForTable,
} from "@/lib/health-data-fetcher"
import { HealthClient } from "@/components/health/health-client"

export default async function Page() {
  let data: Awaited<ReturnType<typeof getHealthRecordsForTable>> = []
  let options: Awaited<ReturnType<typeof getHealthFormOptions>> = { rabbits: [], diseases: [] }
  let analytics: Awaited<ReturnType<typeof getHealthAnalytics>> = {
    currentlySick: 0,
    currentlyRecovering: 0,
    currentlyQuarantined: 0,
    recordsThisMonth: 0,
    overdueFollowUps: 0,
    dueThisWeekFollowUps: 0,
    costThisMonth: 0,
    outcomeBreakdown: [],
    byType: [],
    topDiseases: [],
  }
  let diseases: Awaited<ReturnType<typeof getDiseasesForTable>> = []
  let error: string | null = null

  try {
    ;[data, options, analytics, diseases] = await Promise.all([
      getHealthRecordsForTable(),
      getHealthFormOptions(),
      getHealthAnalytics(),
      getDiseasesForTable(),
    ])
  } catch (err) {
    error = err instanceof Error ? err.message : String(err)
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
      <SidebarInset className="min-w-0 overflow-x-hidden">
        <SiteHeader />
        <main className="mx-auto flex min-w-0 w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <header className="border-b border-border pb-6">
            <p className="eyebrow flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" />
              Care &amp; wellbeing
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
              Health
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
              Keep treatments, recovery, and follow-ups in view with a clear record of care across your herd.
            </p>
          </header>

          {error ? (
            <div className="flex items-center justify-center gap-3 rounded-xl border border-red-300 bg-red-50 p-6 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400 sm:p-10">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>Error loading data: {error}. Check your database connection.</span>
            </div>
          ) : (
            <HealthClient initialData={data} options={options} analytics={analytics} diseases={diseases} />
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
