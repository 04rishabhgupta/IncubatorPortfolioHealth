import {
  Building2,
  FileText,
  HeartPulse,
  LayoutDashboard,
  Network,
  Presentation,
  Radar,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@/types';
import type { Tone } from '@/lib/tones';

export type NavItem = { label: string; href: string; icon: LucideIcon; tone: Tone; badge?: number };

/** The sidebar's pages for a role. The command palette lists the same pages, so both stay in step. */
export function navItemsFor(role: Role, pendingSubmissions = 0): NavItem[] {
  if (role === 'ADMIN') {
    return [
      { label: 'Overview', href: '/admin', icon: LayoutDashboard, tone: 'ocean' },
      { label: 'Portfolio', href: '/portfolio', icon: Building2, tone: 'emerald' },
      { label: 'Assessments', href: '/assessments', icon: HeartPulse, tone: 'violet' },
      { label: 'Mentor Connect', href: '/mentor-connect', icon: Network, tone: 'violet' },
      { label: 'Demo Day', href: '/demo-day', icon: Presentation, tone: 'amber' },
      { label: 'Users & Roles', href: '/admin/users', icon: Users, tone: 'ocean' },
      { label: 'Sector Intel', href: '/sectors', icon: Radar, tone: 'emerald' },
    ];
  }
  return [
    { label: 'Portfolio', href: '/portfolio', icon: Building2, tone: 'emerald' },
    { label: 'Assessments', href: '/assessments', icon: HeartPulse, tone: 'violet' },
    { label: 'Mentor Connect', href: '/mentor-connect', icon: Network, tone: 'violet' },
    { label: 'Demo Day', href: '/demo-day', icon: Presentation, tone: 'amber' },
    { label: 'Submissions', href: '/submissions', icon: FileText, tone: 'amber', badge: pendingSubmissions },
    { label: 'Sector Intel', href: '/sectors', icon: Radar, tone: 'emerald' },
  ];
}

/** "⌘" on Apple platforms, "Ctrl" elsewhere. Client-only (reads navigator). */
export function modKeyLabel(): string {
  if (typeof navigator === 'undefined') return '⌘';
  const p = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || navigator.userAgent;
  return /mac|iphone|ipad|ipod/i.test(p) ? '⌘' : 'Ctrl';
}
