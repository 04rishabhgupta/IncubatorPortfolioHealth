'use client';

import { useStore } from '@/store';
import { TopNavbar } from '@/components/layout/TopNavbar';
import { useEffect, useState } from 'react';

export default function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const { currentUser, users, hydrate, isHydrated } = useStore();

  // Render only after mount: the store is browser-side state, so server-rendering
  // these pages produced hydration mismatches (e.g. Base UI ids, table cells).
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    hydrate();
  }, [hydrate]);

  const activeUser = currentUser || users[0];
  if (!mounted || (!isHydrated && !currentUser)) {
    return (
      <div className="min-h-screen bg-md-surface flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-md-primary border-t-md-secondary-container rounded-full animate-spin" />
          <p className="text-sm text-md-on-surface-variant tracking-[0.018em]">Loading Folio OS…</p>
        </div>
      </div>
    );
  }

  if (!activeUser) return null;

  return (
    <div className="min-h-screen bg-md-surface flex flex-col font-sans text-md-on-surface antialiased lg:pl-[288px]">
      <TopNavbar />
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-6 xl:px-8 py-4 md:py-6">
        {children}
      </main>
      <footer className="py-4 px-4 sm:px-6 lg:px-8 xl:px-10 text-center text-xs tracking-[0.033em] text-md-on-surface-variant">
        FolioOS Incubator Portfolio Health System • Enterprise Edition
      </footer>
    </div>
  );
}
