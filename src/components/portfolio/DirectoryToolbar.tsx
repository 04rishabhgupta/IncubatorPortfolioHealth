'use client';

import { ArrowDownUp, ChevronDown, LayoutGrid, Rows3, Search, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { chipClass } from '@/lib/tones';
import { cn } from '@/lib/utils';
import type { BandFilter, PortfolioFilters, PortfolioSort } from '@/store/prefs';

export type Option = { value: string; label: string };

export const BAND_OPTIONS: Option[] = [
  { value: 'HEALTHY', label: 'Healthy' },
  { value: 'WATCH', label: 'Watch' },
  { value: 'AT_RISK', label: 'At risk' },
  { value: 'CRITICAL', label: 'Critical' },
  { value: 'NONE', label: 'No score yet' },
];

const SORT_OPTIONS: { value: PortfolioSort; label: string }[] = [
  { value: 'attention', label: 'Needs attention first' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'health', label: 'Health (low to high)' },
  { value: 'runway', label: 'Runway (shortest first)' },
  { value: 'investibility', label: 'Investibility (high to low)' },
];

/** Chip that opens a checkbox menu; shows the selection count when anything is picked. */
function MultiFilter({ label, options, value, onChange }: { label: string; options: Option[]; value: string[]; onChange: (v: string[]) => void }) {
  if (options.length < 2 && value.length === 0) return null;
  const active = value.length > 0;
  const toggle = (v: string, on: boolean) => onChange(on ? [...value, v] : value.filter((x) => x !== v));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(chipClass(active), 'outline-none focus-visible:ring-4 focus-visible:ring-[var(--tint-ocean-ring)]')}>
        {label}
        {active && <span className="rounded-full bg-white/25 px-1.5 text-[11px] font-semibold tabular-nums">{value.length}</span>}
        <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          {options.map((o) => (
            <DropdownMenuCheckboxItem key={o.value} checked={value.includes(o.value)} onCheckedChange={(on) => toggle(o.value, on)}>
              {o.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ToggleChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={cn(chipClass(active), 'outline-none focus-visible:ring-4 focus-visible:ring-[var(--tint-ocean-ring)]')}>
      {children}
    </button>
  );
}

export function activeFilterCount(f: PortfolioFilters) {
  return f.bands.length + f.sectors.length + f.stages.length + f.heads.length + (f.managers?.length ?? 0) + [f.needsAttention, f.criticalOnly, f.runwayUnder3, f.pinnedOnly].filter(Boolean).length;
}

export function DirectoryToolbar({
  query,
  onQuery,
  filters,
  onFilters,
  sectors,
  stages,
  heads,
  managers,
  view,
  onView,
}: {
  query: string;
  onQuery: (q: string) => void;
  filters: PortfolioFilters;
  onFilters: (f: PortfolioFilters) => void;
  sectors: Option[];
  stages: Option[];
  /** Only passed for admins. */
  heads?: Option[];
  /** Only passed on a portfolio head's drilldown. */
  managers?: Option[];
  view: 'table' | 'cards';
  onView: (v: 'table' | 'cards') => void;
}) {
  const set = <K extends keyof PortfolioFilters>(k: K, v: PortfolioFilters[K]) => onFilters({ ...filters, [k]: v });
  const anyActive = activeFilterCount(filters) > 0 || query.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search by name, sector or one-liner…"
            aria-label="Search startups"
            className="h-10 w-full rounded-full border border-ink-200 bg-ink-25 pl-10 pr-4 text-sm text-ink-900 outline-none transition-[border-color,box-shadow,background-color] placeholder:text-ink-400 focus:border-[var(--tint-ocean-fg)] focus:bg-surface focus:shadow-[0_0_0_4px_var(--tint-ocean-ring)]"
          />
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger className={cn(chipClass(false), 'h-10 px-4 outline-none focus-visible:ring-4 focus-visible:ring-[var(--tint-ocean-ring)]')}>
              <ArrowDownUp className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Sort:</span> {SORT_OPTIONS.find((o) => o.value === filters.sort)?.label}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuRadioGroup value={filters.sort} onValueChange={(v) => set('sort', v as PortfolioSort)}>
                {SORT_OPTIONS.map((o) => (
                  <DropdownMenuRadioItem key={o.value} value={o.value}>
                    {o.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <div role="group" aria-label="Directory layout" className="inline-flex h-10 items-center rounded-full border border-ink-200 bg-surface p-1">
            {(
              [
                { v: 'table', label: 'Table', icon: Rows3 },
                { v: 'cards', label: 'Cards', icon: LayoutGrid },
              ] as const
            ).map(({ v, label, icon: Icon }) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => onView(v)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]',
                  view === v ? 'bg-[image:var(--grad-brand)] text-white' : 'text-ink-600 hover:text-ink-900',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filters">
        <MultiFilter label="Health band" options={BAND_OPTIONS} value={filters.bands} onChange={(v) => set('bands', v as BandFilter[])} />
        <MultiFilter label="Sector" options={sectors} value={filters.sectors} onChange={(v) => set('sectors', v)} />
        <MultiFilter label="Stage" options={stages} value={filters.stages} onChange={(v) => set('stages', v)} />
        {heads && <MultiFilter label="Portfolio head" options={heads} value={filters.heads} onChange={(v) => set('heads', v)} />}
        {managers && <MultiFilter label="Portfolio manager" options={managers} value={filters.managers ?? []} onChange={(v) => set('managers', v)} />}
        <span className="mx-1 hidden h-5 w-px bg-ink-200 sm:block" aria-hidden />
        <ToggleChip active={filters.needsAttention} onClick={() => set('needsAttention', !filters.needsAttention)}>
          Needs attention
        </ToggleChip>
        <ToggleChip active={filters.criticalOnly} onClick={() => set('criticalOnly', !filters.criticalOnly)}>
          Critical flags
        </ToggleChip>
        <ToggleChip active={filters.runwayUnder3} onClick={() => set('runwayUnder3', !filters.runwayUnder3)}>
          Runway &lt; 3 mo
        </ToggleChip>
        <ToggleChip active={filters.pinnedOnly} onClick={() => set('pinnedOnly', !filters.pinnedOnly)}>
          Pinned
        </ToggleChip>
        {anyActive && (
          <button
            type="button"
            onClick={() => {
              onQuery('');
              onFilters({ ...filters, bands: [], sectors: [], stages: [], heads: [], managers: [], needsAttention: false, criticalOnly: false, runwayUnder3: false, pinnedOnly: false });
            }}
            className="ml-1 inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[13px] font-medium text-ink-500 outline-none hover:text-ink-900 focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
