import { PageLoadingState } from "@/components/shared/page-feedback"

export default function Loading() {
  return (
    <PageLoadingState
      label="Loading SunguraSmart"
      description="Preparing this page and fetching the latest information."
    />
  )
}
