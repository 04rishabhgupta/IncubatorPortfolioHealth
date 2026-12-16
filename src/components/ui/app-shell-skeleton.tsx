import { Skeleton } from '@/components/ui/skeleton';

/**
 * Placeholder for the authenticated app while the session and store load. Mirrors the real
 * shell (sidebar, top bar, page header, KPI row, two cards) so the page doesn't jump when
 * content arrives.
 */
export function AppShellSkeleton() {
  return (
    <div className="folio-canvas min-h-screen font-sans lg:pl-[288px]" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading Folio OS…</span>

      {/* Sidebar */}
      <aside
        aria-hidden
        className="fixed inset-y-0 left-0 hidden w-[288px] flex-col gap-4 border-r border-ink-50 bg-surface/70 px-4 py-4 lg:flex"
      >
        <div className="flex items-center gap-3 px-2 py-2">
          <Skeleton className="size-10 rounded-xl" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        <Skeleton className="h-11 w-full rounded-full" />
        <Skeleton className="mt-2 h-3 w-20" />
        <div className="space-y-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-2 py-2">
              <Skeleton className="size-8 rounded-lg" />
              <Skeleton className="h-3.5" style={{ width: `${55 + ((i * 17) % 35)}%` }} />
            </div>
          ))}
        </div>
      </aside>

      {/* Top bar */}
      <div aria-hidden className="flex h-[72px] items-center gap-3 px-3 sm:px-5">
        <Skeleton className="hidden h-11 max-w-[560px] flex-1 rounded-full md:block" />
        <div className="ml-auto flex items-center gap-2">
          <Skeleton className="hidden h-11 w-36 rounded-full sm:block" />
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="h-11 w-44 rounded-full" />
        </div>
      </div>

      {/* Page */}
      <div aria-hidden className="mx-auto max-w-[1480px] px-3 pt-2 sm:px-5 lg:px-7">
        <Skeleton className="mb-4 h-3 w-32" />
        <div className="mb-6 space-y-2.5">
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-4 w-[28rem] max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-[var(--card-radius)] border border-ink-100 bg-surface p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-xl" />
                <Skeleton className="h-3.5 w-28" />
              </div>
              <Skeleton className="mt-5 h-8 w-20" />
              <Skeleton className="mt-3 h-3 w-36" />
            </div>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
          {[0, 1].map((c) => (
            <div key={c} className="rounded-[var(--card-radius)] border border-ink-100 bg-surface p-6">
              <div className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-xl" />
                <Skeleton className="h-4 w-40" />
              </div>
              <div className="mt-6 flex h-48 items-end gap-3">
                {Array.from({ length: c === 0 ? 6 : 4 }).map((_, i) => (
                  <Skeleton key={i} className="flex-1 rounded-xl" style={{ height: `${45 + ((i * 23) % 50)}%` }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
