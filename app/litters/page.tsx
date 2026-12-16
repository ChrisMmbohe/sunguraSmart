import type { CSSProperties } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import {
  getLittersForTable,
  getBreedingsAvailableForLitter,
} from "@/lib/litters-data-fetcher";
import { LittersClient } from "@/components/litters/litters-client";
import { PageErrorState } from "@/components/shared/page-feedback"
import type { BreedingOption, LitterTableData } from "./types";

export default async function LittersPage() {
  let data: LitterTableData[] = [];
  let breedingOptions: BreedingOption[] = [];
  let error: string | null = null;

  try {
    ;[data, breedingOptions] = await Promise.all([
      getLittersForTable(),
      getBreedingsAvailableForLitter(),
    ]);
  } catch {
    error = "We could not load this page. Please try again.";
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
              Kindling &amp; outcomes
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
              Litters
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
              Follow each litter from kindling through nursing, losses, and weaning.
            </p>
          </header>

          {error ? (
            <PageErrorState description={error} />
          ) : (
            <LittersClient initialData={data} breedingOptions={breedingOptions} />
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
