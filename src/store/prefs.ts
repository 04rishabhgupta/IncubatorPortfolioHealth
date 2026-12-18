'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Per-user UI preferences (pinned startups, hidden overview sections, palette recents).
 * Browser-only and keyed by user id, so switching demo roles keeps each user's own setup.
 * Kept apart from the main data store on purpose: nothing here is synced to Supabase.
 */

export type RecentItem = { kind: 'startup' | 'sector' | 'page'; id: string; label: string; href: string };

export type PortfolioSort = 'attention' | 'name' | 'health' | 'runway' | 'investibility';
export type BandFilter = 'HEALTHY' | 'WATCH' | 'AT_RISK' | 'CRITICAL' | 'NONE';

/** Portfolio directory filters (search text is intentionally not persisted). */
export type PortfolioFilters = {
  bands: BandFilter[];
  sectors: string[];
  stages: string[];
  heads: string[];
  /** Portfolio managers (associates); '__none__' means unassigned. Only used on a head's drilldown. */
  managers: string[];
  needsAttention: boolean;
  criticalOnly: boolean;
  runwayUnder3: boolean;
  pinnedOnly: boolean;
  sort: PortfolioSort;
};

export const DEFAULT_PORTFOLIO_FILTERS: PortfolioFilters = {
  bands: [],
  sectors: [],
  stages: [],
  heads: [],
  managers: [],
  needsAttention: false,
  criticalOnly: false,
  runwayUnder3: false,
  pinnedOnly: false,
  sort: 'attention',
};

export type UserPrefs = {
  pinned: string[];
  hiddenSections: string[];
  pinHintDismissed: boolean;
  recent: RecentItem[];
  /** Added later: may be missing on stored prefs, so read with a fallback. */
  portfolioView?: 'table' | 'cards';
  portfolioFilters?: PortfolioFilters;
};

const EMPTY: UserPrefs = { pinned: [], hiddenSections: [], pinHintDismissed: false, recent: [] };
const MAX_RECENT = 6;

type PrefsState = {
  byUser: Record<string, UserPrefs>;
  togglePin: (userId: string, startupId: string) => boolean;
  setHiddenSections: (userId: string, ids: string[]) => void;
  dismissPinHint: (userId: string) => void;
  pushRecent: (userId: string, item: RecentItem) => void;
  setPortfolioView: (userId: string, view: 'table' | 'cards') => void;
  setPortfolioFilters: (userId: string, filters: PortfolioFilters) => void;
};

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set, get) => {
      const update = (userId: string, fn: (p: UserPrefs) => UserPrefs) =>
        set((s) => ({ byUser: { ...s.byUser, [userId]: fn(s.byUser[userId] ?? EMPTY) } }));
      return {
        byUser: {},
        togglePin: (userId, startupId) => {
          const pinnedNow = !(get().byUser[userId]?.pinned ?? []).includes(startupId);
          update(userId, (p) => ({
            ...p,
            pinned: pinnedNow ? [...p.pinned, startupId] : p.pinned.filter((id) => id !== startupId),
          }));
          return pinnedNow;
        },
        setHiddenSections: (userId, ids) => update(userId, (p) => ({ ...p, hiddenSections: ids })),
        dismissPinHint: (userId) => update(userId, (p) => ({ ...p, pinHintDismissed: true })),
        setPortfolioView: (userId, view) => update(userId, (p) => ({ ...p, portfolioView: view })),
        setPortfolioFilters: (userId, filters) => update(userId, (p) => ({ ...p, portfolioFilters: filters })),
        pushRecent: (userId, item) =>
          update(userId, (p) => ({
            ...p,
            recent: [item, ...p.recent.filter((r) => !(r.kind === item.kind && r.id === item.id))].slice(0, MAX_RECENT),
          })),
      };
    },
    { name: 'folio-prefs', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

/** Preferences for one user (stable empty defaults when none are stored yet). */
export function useUserPrefs(userId: string | undefined): UserPrefs {
  return usePrefsStore((s) => (userId ? s.byUser[userId] : undefined) ?? EMPTY);
}
