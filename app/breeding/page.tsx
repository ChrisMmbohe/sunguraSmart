import type { CSSProperties } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AlertTriangle } from "lucide-react";
import { getBreedingOptions, getBreedingsForTable } from "@/lib/breeding-data-fetcher";
import { BreedingsClient } from "@/components/breeding/breedings-client";

export default async function BreedingPage() {
  let data: Awaited<ReturnType<typeof getBreedingsForTable>> = [];
  let options: Awaited<ReturnType<typeof getBreedingOptions>> = { does: [], bucks: [] };
  let error: string | null = null;
  try {
    [data, options] = await Promise.all([getBreedingsForTable(), getBreedingOptions()]);
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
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
              Breeding ledger
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
              Breeding
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
              Keep pairings, expected kindling dates, and outcomes together in one clear register.
            </p>
          </header>

          {error ? (
            <div className="flex items-center justify-center gap-3 rounded-xl border border-red-300 bg-red-50 p-6 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400 sm:p-10">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>Error loading data: {error}. Check your database connection.</span>
            </div>
          ) : (
            <BreedingsClient initialData={data} options={options} />
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}