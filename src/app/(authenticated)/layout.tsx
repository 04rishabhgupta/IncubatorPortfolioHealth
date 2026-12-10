'use client';

import { useStore } from '@/store';
import { TopNavbar } from '@/components/layout/TopNavbar';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

const CRUMBS: [RegExp, string][] = [
  [/^\/admin\/users/, 'Users & Roles'],
  [/^\/admin\/managers/, 'Portfolio head'],
  [/^\/admin/, 'Overview'],
  [/^\/portfolio/, 'Portfolio'],
  [/^\/startups\//, 'Startup'],
  [/^\/assessments/, 'Assessments'],
  [/^\/mentor-connect/, 'Mentor Connect'],
  [/^\/demo-day/, 'Demo Day'],
  [/^\/submissions/, 'Submissions'],
  [/^\/sectors\/./, 'Sector detail'],
  [/^\/sectors/, 'Sector Intel'],
];

export default function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const { currentUser, users, hydrate, isHydrated } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const crumb = CRUMBS.find(([re]) => re.test(pathname))?.[1];

  // Render only after mount: the store is browser-side state, so server-rendering
  // these pages produced hydration mismatches (e.g. Base UI ids, table cells).
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    hydrate();
  }, [hydrate]);

  const activeUser = currentUser || users[0];
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const blockedFromAdmin = isAdminRoute && isHydrated && activeUser?.role !== 'ADMIN';

  // Client-side backup for the middleware guard: non-admins never see admin pages.
  useEffect(() => {
    if (blockedFromAdmin) router.replace('/portfolio');
  }, [blockedFromAdmin, router]);

  if (!mounted || (!isHydrated && !currentUser) || (isAdminRoute && !isHydrated) || blockedFromAdmin) {
    return (
      <div className="min-h-screen bg-md-surface flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full border-4 border-[#DBEAFE] border-t-[#2563EB] animate-spin" />
          <p className="text-sm text-md-on-surface-variant tracking-[0.018em]">Loading Folio OS…</p>
        </div>
      </div>
    );
  }

  if (!activeUser) return null;

  return (
    <div className="folio-canvas min-h-screen flex flex-col font-sans text-md-on-surface antialiased lg:pl-[288px]">
      <TopNavbar />
      <main className="flex-1 w-full px-3 sm:px-5 lg:px-7 pb-4">
        <div className="mx-auto min-h-full max-w-[1480px] pt-2 pb-6">
          {crumb && (
            <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-[12.5px] text-[#667085]">
              <Link href="/" className="hover:text-[#101828]">Folio OS</Link>
              <ChevronRight className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden="true" />
              <span className="font-medium text-[#101828]">{crumb}</span>
            </nav>
          )}
          {children}
        </div>
      </main>
      <footer className="py-4 px-4 text-center text-xs text-[#98A2B3]">
        Folio OS · Incubator Portfolio Health · FITT, IIT Delhi
      </footer>
    </div>
  );
}
