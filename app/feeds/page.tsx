import type { CSSProperties } from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AlertTriangle } from "lucide-react"

import {
  getFeedLogs,
  getFeedTypes,
  getFeedFormOptions,
  getFeedAnalytics,
  getFeedCurrency,
} from "@/lib/feeds-data-fetcher"
import { FeedsClient } from "@/components/feeds/feeds-client"

export default async function Page() {
  let logs: Awaited<ReturnType<typeof getFeedLogs>> = []
  let feedTypes: Awaited<ReturnType<typeof getFeedTypes>> = []
  let options: Awaited<ReturnType<typeof getFeedFormOptions>> = { feedTypes: [], cages: [] }
  let analytics: Awaited<ReturnType<typeof getFeedAnalytics>> = {
    totalFeedTypes: 0,
    lowStockCount: 0,
    totalStockValue: 0,
    logsThisMonth: 0,
    feedEfficiency: { pelletsGramsPerRabbitPerDay: 0, activeRabbitCount: 0, totalPelletsConsumedKg: 0 },
    pelletsConsumptionTrend: [],
    feedSpendTrend: [],
    consumptionByCategory: [],
    lowStockItems: [],
  }
  let currency = "KES"
  let error: string | null = null

  try {
    ;[logs, feedTypes, options, analytics, currency] = await Promise.all([
      getFeedLogs(),
      getFeedTypes(),
      getFeedFormOptions(),
      getFeedAnalytics(),
      getFeedCurrency(),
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
              Feed room · stock &amp; use
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
              Feeds
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
              Keep feed supplies, restocks and daily consumption in one clear farm record.
            </p>
          </header>

          {error ? (
            <div className="flex items-center justify-center gap-3 rounded-xl border border-red-300 bg-red-50 p-6 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400 sm:p-10">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>Error loading data: {error}. Check your database connection.</span>
            </div>
          ) : (
            <FeedsClient
              initialLogs={logs}
              initialFeedTypes={feedTypes}
              options={options}
              analytics={analytics}
              currency={currency}
            />
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
