'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import {
  ArrowRight,
  Clock,
  CornerDownLeft,
  Moon,
  Pin,
  PinOff,
  Plus,
  Radar,
  Search,
  Sun,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from '@/store';
import { usePrefsStore, useUserPrefs, type RecentItem } from '@/store/prefs';
import { can, scopeStartups } from '@/lib/rbac';
import { SECTOR_PROFILES } from '@/data/sectorProfiles';
import { ToneAvatar, ToneIcon, TONES, type Tone } from '@/lib/tones';
import { cn } from '@/lib/utils';
import { navItemsFor, modKeyLabel } from './nav';
import { toast } from 'sonner';

type Group = 'Recent' | 'Startups' | 'Sectors' | 'Pages' | 'Actions';
const GROUP_ORDER: Group[] = ['Recent', 'Startups', 'Sectors', 'Pages', 'Actions'];

type Item = {
  key: string;
  group: Group;
  label: string;
  hint?: string;
  keywords?: string;
  /** Leading visual: an avatar name (startups) or an icon + tone. */
  avatar?: string;
  icon?: LucideIcon;
  tone?: Tone;
  trailing?: React.ReactNode;
  recent?: RecentItem;
  run: () => void;
};

/** Higher is better; 0 means no match. Prefix > word-start > substring > in-order letters. */
function score(item: Item, q: string): number {
  const label = item.label.toLowerCase();
  if (label.startsWith(q)) return 4;
  if (label.split(/[\s&/·-]+/).some((w) => w.startsWith(q))) return 3;
  if (label.includes(q)) return 2;
  const hay = `${item.hint ?? ''} ${item.keywords ?? ''}`.toLowerCase();
  if (hay.includes(q)) return 1.5;
  let i = 0;
  for (const ch of label) if (ch === q[i]) i++;
  return i === q.length && q.length >= 3 ? 1 : 0;
}

export function CommandPalette({
  open,
  onOpenChange,
  onAddStartup,
  onInviteStaff,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddStartup: () => void;
  onInviteStaff: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { currentUser, startups, submissions } = useStore();
  const prefs = useUserPrefs(currentUser?.id);
  const togglePin = usePrefsStore((s) => s.togglePin);
  const pushRecent = usePrefsStore((s) => s.pushRecent);

  const [query, setQuery] = React.useState('');
  const [active, setActive] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const listId = React.useId();

  React.useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
    }
  }, [open]);

  const items = React.useMemo<Item[]>(() => {
    if (!currentUser) return [];
    const uid = currentUser.id;
    const go = (href: string, recent?: RecentItem) => () => {
      if (recent) pushRecent(uid, recent);
      router.push(href);
    };
    const visible = scopeStartups(currentUser, startups).filter((s) => !s.archived);
    const out: Item[] = [];

    for (const s of visible) {
      const recent: RecentItem = { kind: 'startup', id: s.id, label: s.name, href: `/startups/${s.id}` };
      out.push({
        key: `startup:${s.id}`,
        group: 'Startups',
        label: s.name,
        hint: s.oneLiner,
        keywords: `${s.sector} ${s.stage}`,
        avatar: s.name,
        trailing: prefs.pinned.includes(s.id) ? <Pin className="h-3.5 w-3.5 text-[var(--tint-amber-fg)]" aria-label="Pinned" /> : undefined,
        recent,
        run: go(recent.href, recent),
      });
    }

    for (const p of SECTOR_PROFILES) {
      const recent: RecentItem = { kind: 'sector', id: p.sector, label: p.label, href: `/sectors/${p.sector}` };
      out.push({
        key: `sector:${p.sector}`,
        group: 'Sectors',
        label: p.label,
        hint: p.tagline,
        keywords: `${p.shortLabel} ${p.sector}`,
        icon: Radar,
        tone: 'emerald',
        recent,
        run: go(recent.href, recent),
      });
    }

    const pending = submissions.filter((s) => s.status === 'PENDING_REVIEW').length;
    for (const n of navItemsFor(currentUser.role, pending)) {
      const recent: RecentItem = { kind: 'page', id: n.href, label: n.label, href: n.href };
      out.push({
        key: `page:${n.href}`,
        group: 'Pages',
        label: n.label,
        hint: 'Go to page',
        icon: n.icon,
        tone: n.tone,
        recent,
        run: go(n.href, recent),
      });
    }

    const onStartup = pathname.match(/^\/startups\/([^/?#]+)/)?.[1];
    const here = onStartup ? visible.find((s) => s.id === decodeURIComponent(onStartup)) : undefined;
    if (here) {
      const pinned = prefs.pinned.includes(here.id);
      out.push({
        key: 'action:pin',
        group: 'Actions',
        label: pinned ? `Unpin ${here.name}` : `Pin ${here.name}`,
        hint: pinned ? 'Remove from your pinned strip' : 'Show it at the top of your dashboard',
        keywords: 'pin favourite favorite star',
        icon: pinned ? PinOff : Pin,
        tone: 'amber',
        run: () => {
          const now = togglePin(uid, here.id);
          toast.success(now ? `Pinned ${here.name}` : `Unpinned ${here.name}`);
        },
      });
    }
    if (can(currentUser, 'create_startup')) {
      out.push({ key: 'action:add', group: 'Actions', label: 'Add startup', hint: 'Upload a FITT tracker or enter details', keywords: 'new create upload', icon: Plus, tone: 'ocean', run: onAddStartup });
    }
    if (currentUser.role === 'ADMIN') {
      out.push({ key: 'action:invite', group: 'Actions', label: 'Invite staff', hint: 'Add a portfolio head or manager', keywords: 'user team member', icon: UserPlus, tone: 'violet', run: onInviteStaff });
    }
    const dark = resolvedTheme === 'dark';
    out.push({
      key: 'action:theme',
      group: 'Actions',
      label: dark ? 'Switch to light theme' : 'Switch to dark theme',
      hint: 'Appearance',
      keywords: 'theme dark light mode appearance',
      icon: dark ? Sun : Moon,
      tone: 'neutral',
      run: () => setTheme(dark ? 'light' : 'dark'),
    });
    return out;
  }, [currentUser, startups, submissions, prefs.pinned, pathname, resolvedTheme, router, pushRecent, togglePin, setTheme, onAddStartup, onInviteStaff]);

  const results = React.useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Empty: recent picks first (still valid for this user), then pages and actions.
      const byKey = new Map(items.map((i) => [i.key, i]));
      const recent = prefs.recent
        .map((r) => byKey.get(`${r.kind}:${r.id}`))
        .filter((i): i is Item => Boolean(i))
        .map((i) => ({ ...i, key: `recent:${i.key}`, group: 'Recent' as Group }));
      return [...recent, ...items.filter((i) => i.group === 'Pages' || i.group === 'Actions')];
    }
    const scored = items
      .map((i) => ({ i, s: score(i, q) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => GROUP_ORDER.indexOf(a.i.group) - GROUP_ORDER.indexOf(b.i.group) || b.s - a.s);
    const perGroup: Record<string, number> = {};
    return scored
      .filter((x) => (perGroup[x.i.group] = (perGroup[x.i.group] ?? 0) + 1) <= (x.i.group === 'Startups' ? 8 : 5))
      .map((x) => x.i);
  }, [items, query, prefs.recent]);

  const clamped = Math.min(active, Math.max(results.length - 1, 0));

  React.useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${clamped}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [clamped]);

  const runItem = (item: Item | undefined) => {
    if (!item) return;
    onOpenChange(false);
    // Let the dialog start closing (and return focus) before navigating or opening a modal.
    window.setTimeout(item.run, 0);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (results.length ? (Math.min(a, results.length - 1) + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (results.length ? (Math.min(a, results.length - 1) - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActive(Math.max(results.length - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runItem(results[clamped]);
    }
  };

  const optionId = (i: number) => `${listId}-opt-${i}`;
  let lastGroup: Group | null = null;
  const mod = modKeyLabel();

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 isolate z-[70] bg-[#0B1220]/45 backdrop-blur-[2px] duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup
          initialFocus={inputRef}
          aria-label="Command palette"
          className="fixed left-1/2 top-[12vh] z-[70] flex max-h-[min(560px,76vh)] w-[calc(100%-2rem)] max-w-[640px] -translate-x-1/2 flex-col overflow-hidden rounded-[22px] bg-surface text-ink-900 shadow-[0_32px_80px_-24px_rgb(16_24_40/0.55)] ring-1 ring-ink-200 outline-none duration-150 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
        >
          <DialogPrimitive.Title className="sr-only">Search and commands</DialogPrimitive.Title>
          <div className="flex items-center gap-3 border-b border-ink-100 px-5">
            <Search className="h-5 w-5 shrink-0 text-ink-500" aria-hidden />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Search startups, sectors, pages or actions…"
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={results.length ? optionId(clamped) : undefined}
              className="h-14 w-full bg-transparent text-[15px] text-ink-900 placeholder:text-ink-400 focus:outline-none"
            />
            <kbd className="hidden shrink-0 rounded-md border border-ink-200 bg-ink-25 px-1.5 py-0.5 text-[11px] font-semibold text-ink-500 sm:block">Esc</kbd>
          </div>

          <div ref={listRef} id={listId} role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto p-2">
            {results.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                <ToneIcon tone="neutral" icon={Search} />
                <p className="text-sm font-semibold text-ink-900">No matches for “{query.trim()}”</p>
                <p className="text-xs text-ink-500">Try a startup name, a sector like “agri”, or a page.</p>
              </div>
            ) : (
              results.map((item, i) => {
                const header = item.group !== lastGroup ? item.group : null;
                lastGroup = item.group;
                const selected = i === clamped;
                return (
                  <React.Fragment key={item.key}>
                    {header && (
                      <div role="presentation" className="flex items-center gap-1.5 px-3 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400 first:pt-1.5">
                        {header === 'Recent' && <Clock className="h-3 w-3" aria-hidden />}
                        {header}
                      </div>
                    )}
                    <div
                      id={optionId(i)}
                      role="option"
                      aria-selected={selected}
                      data-index={i}
                      onMouseMove={() => active !== i && setActive(i)}
                      onClick={() => runItem(item)}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                        selected ? 'bg-[var(--tint-ocean-bg)] ring-1 ring-inset ring-[var(--tint-ocean-ring)]' : 'hover:bg-ink-25',
                      )}
                    >
                      {item.avatar ? (
                        <ToneAvatar name={item.avatar} square size="sm" />
                      ) : item.icon ? (
                        <span className={cn('inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px]', TONES[item.tone ?? 'neutral'].soft)} aria-hidden>
                          <item.icon className="h-4 w-4" />
                        </span>
                      ) : null}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink-900">{item.label}</span>
                        {item.hint && <span className="block truncate text-xs text-ink-500">{item.hint}</span>}
                      </span>
                      {item.trailing}
                      {selected ? (
                        <CornerDownLeft className="h-4 w-4 shrink-0 text-[var(--tint-ocean-fg)]" aria-hidden />
                      ) : (
                        <ArrowRight className="h-4 w-4 shrink-0 text-ink-300" aria-hidden />
                      )}
                    </div>
                  </React.Fragment>
                );
              })
            )}
          </div>

          <div className="flex items-center gap-4 border-t border-ink-100 bg-ink-25 px-5 py-2.5 text-[11.5px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-ink-200 bg-surface px-1 font-sans">↑</kbd>
              <kbd className="rounded border border-ink-200 bg-surface px-1 font-sans">↓</kbd>
              navigate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-ink-200 bg-surface px-1 font-sans">↵</kbd>
              open
            </span>
            <span className="ml-auto inline-flex items-center gap-1.5">
              <kbd className="rounded border border-ink-200 bg-surface px-1 font-sans">{mod}</kbd>
              <kbd className="rounded border border-ink-200 bg-surface px-1 font-sans">K</kbd>
              toggle
            </span>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
