"use client"

import { PageErrorState } from "@/components/shared/page-feedback"

export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <PageErrorState
      title="We could not load this page"
      description="Your information is still safe. Try loading the page again."
      onRetry={reset}
    />
  )
}
