export default function OnboardingLoading() {
  return (
    <main
      className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-8"
      aria-label="Loading farm setup"
    >
      <div className="w-full max-w-2xl animate-pulse rounded-2xl border border-border bg-card p-8">
        <div className="h-3 w-24 rounded bg-muted" />
        <div className="mt-6 h-8 w-56 rounded bg-muted" />
        <div className="mt-3 h-4 w-72 max-w-full rounded bg-muted" />
        <div className="mt-8 h-11 rounded-lg bg-muted" />
        <div className="mt-4 h-11 rounded-lg bg-muted" />
        <div className="mt-4 h-11 rounded-lg bg-muted" />
      </div>
    </main>
  );
}