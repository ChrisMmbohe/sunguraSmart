import type { CSSProperties } from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

import {
  getFinanceTransactions,
  getFinanceFormOptions,
  getFinanceAnalytics,
  getFinanceCurrency,
} from "@/lib/finances-data-fetcher"
import { FinancesClient } from "@/components/finances/finances-client"
import { PageErrorState } from "@/components/shared/page-feedback"

export default async function Page() {
  let data: Awaited<ReturnType<typeof getFinanceTransactions>> = []
  let options: Awaited<ReturnType<typeof getFinanceFormOptions>> = { rabbits: [], feedTypes: [] }
  let analytics: Awaited<ReturnType<typeof getFinanceAnalytics>> = {
    totalRevenue: 0,
    totalExpenses: 0,
    netProfit: 0,
    profitMarginPct: 0,
    transactionCountThisMonth: 0,
    monthlyTrend: [],
    revenueByItemType: [],
    expensesByCategory: [],
  }
  let currency = "KES"
  let error: string | null = null

  try {
    ;[data, options, analytics, currency] = await Promise.all([
      getFinanceTransactions(),
      getFinanceFormOptions(),
      getFinanceAnalytics(),
      getFinanceCurrency(),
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
              Farm accounts
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
              Finances
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
              Keep sales, running costs, and the health of your farm business in one clear ledger.
            </p>
          </header>

          {error ? (
            <PageErrorState description={error} />
          ) : (
            <FinancesClient initialData={data} options={options} analytics={analytics} currency={currency} />
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
