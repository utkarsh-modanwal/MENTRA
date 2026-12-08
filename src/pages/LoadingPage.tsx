export function LoadingPage() {
  return (
    <div
      className="grid min-h-[60vh] place-items-center px-5"
      role="status"
      aria-live="polite"
    >
      <div className="text-center">
        <span className="mx-auto block size-8 animate-pulse rounded-full bg-sage" />
        <p className="mt-4 text-sm text-ink-soft">Making a little space…</p>
      </div>
    </div>
  )
}
