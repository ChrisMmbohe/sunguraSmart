"use client"

import type { ReactNode } from "react"
import { AlertTriangle, Inbox, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"

interface PageLoadingStateProps {
  label?: string
  description?: string
}

export function PageLoadingState({
  label = "Loading your workspace",
  description = "Fetching the latest farm information.",
}: PageLoadingStateProps) {
  return (
    <main
      className="mx-auto flex min-h-[60vh] w-full max-w-3xl items-center justify-center px-4 py-10"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="flex size-12 items-center justify-center rounded-full border border-border bg-card">
          <LoaderCircle className="size-5 animate-spin text-primary motion-reduce:animate-none" />
        </div>
        <p className="mt-4 font-display text-base font-semibold text-foreground">{label}</p>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
    </main>
  )
}

interface PageErrorStateProps {
  title?: string
  description?: string
  onRetry?: () => void
}

export function PageErrorState({
  title = "We could not load this information",
  description = "Please try again. If the problem continues, refresh the page or contact support.",
  onRetry,
}: PageErrorStateProps) {
  return (
    <section
      role="alert"
      className="mx-auto flex min-h-[40vh] w-full max-w-2xl items-center justify-center px-4 py-10"
    >
      <div className="w-full rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center sm:p-8">
        <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-destructive/10">
          <AlertTriangle className="size-5 text-destructive" />
        </div>
        <h2 className="mt-4 font-display text-lg font-semibold text-foreground">{title}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
        {onRetry && (
          <Button type="button" className="mt-5" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </section>
  )
}

interface EmptyStateProps {
  title?: string
  description: string
  action?: ReactNode
}

export function EmptyState({
  title = "Nothing here yet",
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-36 flex-col items-center justify-center px-6 py-8 text-center">
      <div className="flex size-10 items-center justify-center rounded-full border border-border bg-muted/40">
        <Inbox className="size-5 text-muted-foreground" />
      </div>
      <p className="mt-3 font-display text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-md text-sm leading-5 text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
