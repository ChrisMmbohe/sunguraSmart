import type { CSSProperties } from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AlertTriangle } from "lucide-react"

import { getRabbitsForTable, getRabbitFormOptions } from "@/lib/data-fetcher"
import { RabbitsClient } from "@/components/rabbits/rabbits-client"

export default async function Page() {
  let data: Awaited<ReturnType<typeof getRabbitsForTable>> = []
  let options: Awaited<ReturnType<typeof getRabbitFormOptions>> = {
    breeds: [],
    cages: [],
    bucks: [],
    does: [],
  }
  let error: string | null = null

  try {
    ;[data, options] = await Promise.all([getRabbitsForTable(), getRabbitFormOptions()])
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
        <main className="mx-auto flex min-w-0 w-full flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <header className="flex flex-col gap-4 border-b border-border pb-6">
            <div>
              <p className="eyebrow flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" />
                Herd directory
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                Rabbits
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                Your complete herd record, from identity and housing to health and weight.
              </p>
            </div>
          </header>

          {error ? (
            <div className="flex items-center justify-center gap-3 rounded-lg border border-red-300 bg-red-50 p-10 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              Error loading data: {error}. Check your database connection.
            </div>
          ) : (
            <RabbitsClient initialData={data} options={options} />
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
