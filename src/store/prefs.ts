'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Per-user UI preferences (pinned startups, hidden overview sections, palette recents).
 * Browser-only and keyed by user id, so switching demo roles keeps each user's own setup.
 * Kept apart from the main data store on purpose: nothing here is synced to Supabase.
 */

export type RecentItem = { kind: 'startup' | 'sector' | 'page'; id: string; label: string; href: string };

export type UserPrefs = {
  pinned: string[];
  hiddenSections: string[];
  pinHintDismissed: boolean;
  recent: RecentItem[];
};

const EMPTY: UserPrefs = { pinned: [], hiddenSections: [], pinHintDismissed: false, recent: [] };
const MAX_RECENT = 6;

type PrefsState = {
  byUser: Record<string, UserPrefs>;
  togglePin: (userId: string, startupId: string) => boolean;
  setHiddenSections: (userId: string, ids: string[]) => void;
  dismissPinHint: (userId: string) => void;
  pushRecent: (userId: string, item: RecentItem) => void;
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
