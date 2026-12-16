'use client';

import * as React from 'react';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store';
import { usePrefsStore, useUserPrefs } from '@/store/prefs';
import { cn } from '@/lib/utils';

/** Every section of the Admin Overview a user can hide. Order = page order. */
export const OVERVIEW_SECTIONS = [
  { id: 'pinned', label: 'Pinned startups', group: 'Sections' },
  { id: 'kpi.startups', label: 'Total startups', group: 'KPI cards' },
  { id: 'kpi.applications', label: 'Active applications', group: 'KPI cards' },
  { id: 'kpi.funding', label: 'Funding disbursed', group: 'KPI cards' },
  { id: 'kpi.mentors', label: 'Mentors active', group: 'KPI cards' },
  { id: 'highlights', label: 'Portfolio health & assessments', group: 'Sections' },
  { id: 'heads', label: 'Portfolio head comparison', group: 'Sections' },
  { id: 'pipeline', label: 'Demo Day & VC pitch pipeline', group: 'Sections' },
  { id: 'attention', label: 'Ventures requiring attention', group: 'Sections' },
] as const;

export type OverviewSectionId = (typeof OVERVIEW_SECTIONS)[number]['id'];

/** `show(id)` is false for sections the signed-in user has hidden. */
export function useOverviewVisibility() {
  const userId = useStore((s) => s.currentUser?.id);
  const { hiddenSections } = useUserPrefs(userId);
  return React.useCallback((id: OverviewSectionId) => !hiddenSections.includes(id), [hiddenSections]);
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="group flex w-full items-center justify-between gap-4 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-ink-25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457B9D]"
    >
      <span className={cn('text-sm', checked ? 'font-medium text-ink-900' : 'text-ink-500')}>{label}</span>
      <span
        aria-hidden
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-[image:var(--grad-ocean)]' : 'bg-ink-300',
        )}
      >
        <span
          className={cn(
            'absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-[0_1px_2px_rgb(16_24_40/0.3)] transition-transform',
            checked && 'translate-x-4',
          )}
        />
      </span>
    </button>
  );
}

/** "Customize" button + dialog that shows/hides Admin Overview sections, saved per user. */
export function CustomizeOverview({ className }: { className?: string }) {
  const userId = useStore((s) => s.currentUser?.id);
  const { hiddenSections } = useUserPrefs(userId);
  const setHiddenSections = usePrefsStore((s) => s.setHiddenSections);
  const [open, setOpen] = React.useState(false);
  if (!userId) return null;

  const toggle = (id: string) =>
    setHiddenSections(userId, hiddenSections.includes(id) ? hiddenSections.filter((h) => h !== id) : [...hiddenSections, id]);
  const groups = ['KPI cards', 'Sections'] as const;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <SlidersHorizontal className="h-4 w-4" aria-hidden />
        Customize
        {hiddenSections.length > 0 && (
          <span className="rounded-full bg-white/20 px-1.5 text-[11px] font-semibold tabular-nums" aria-label={`${hiddenSections.length} hidden`}>
            {hiddenSections.length}
          </span>
        )}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-0 p-0 sm:max-w-md">
          <div className="border-b border-ink-100 px-6 pb-4 pt-6">
            <DialogTitle className="font-heading text-lg font-semibold tracking-[-0.02em] text-ink-900">Customize overview</DialogTitle>
            <DialogDescription className="mt-1 text-[13px] text-ink-500">
              Choose what appears on your overview. Saved for your account on this browser.
            </DialogDescription>
          </div>
          <div className="max-h-[60vh] overflow-y-auto px-3 py-3">
            {groups.map((g) => (
              <div key={g} className="pb-2">
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">{g}</p>
                {OVERVIEW_SECTIONS.filter((s) => s.group === g).map((s) => (
                  <Switch key={s.id} label={s.label} checked={!hiddenSections.includes(s.id)} onChange={() => toggle(s.id)} />
                ))}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-ink-100 bg-ink-25 px-6 py-4">
            <Button variant="ghost" size="sm" onClick={() => setHiddenSections(userId, [])} disabled={hiddenSections.length === 0}>
              <RotateCcw />
              Reset to default
            </Button>
            <Button size="sm" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
