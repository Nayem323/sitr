import { Spinner } from "./Spinner";

/** Ledger-shaped placeholder shown while a page's data loads. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <p className="sr-only">Loading…</p>
      <div className="mb-6 flex items-end justify-between">
        <div className="space-y-2"><div className="skeleton h-8 w-48" /><div className="skeleton h-4 w-72" /></div>
        <span className="flex items-center gap-2 text-sm text-ink-soft"><Spinner />Loading</span>
      </div>
      <div className="sheet p-4">
        <div className="mb-3 border-b-2 border-ink/30 pb-3"><div className="skeleton h-4 w-1/3" /></div>
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-rule py-3">
            <div className="skeleton h-4 flex-1" style={{ maxWidth: `${60 - (i % 3) * 12}%` }} />
            <div className="skeleton ml-auto h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
