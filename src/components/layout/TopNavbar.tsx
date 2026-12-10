'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { TODAY } from '@/lib/clock';
import { usePathname, useRouter } from 'next/navigation';
import { useStore } from '@/store';
import { AppNotification } from '@/types';
import {
  Bell,
  Search,
  Plus,
  CheckCheck,
  AlertTriangle,
  TrendingUp,
  FileText,
  Users,
  Sparkles,
  X,
  ChevronDown,
  CalendarDays,
  LogOut,
  ExternalLink,
  Building2,
  LayoutDashboard,
  HeartPulse,
  Network,
  Presentation,
  Menu,
  UserCheck,
  Radar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TONES, type Tone } from '@/lib/tones';
import { StartupUploadModal } from '@/components/portfolio/StartupUploadModal';
import { users, demoPasswords } from '@/data/seed/users';
import { createClient } from '@/lib/supabase/client';
import { userFromProfile } from '@/lib/supabase/mappers';
import { useRealtimeNotifications } from '@/hooks/useRealtimeNotifications';

export function TopNavbar() {
  const router = useRouter();
  const pathname = usePathname();
  useRealtimeNotifications();
  const {
    currentUser,
    login,
    logout,
    hydrate,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    startups,
    submissions,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcut for search (Cmd+K or Ctrl+K)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        const input = searchRef.current?.querySelector('input');
        input?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'ADMIN';
  const pendingSubmissionsCount = submissions.filter((s) => s.status === 'PENDING_REVIEW').length;
  const unreadCount = notifications.filter((n) => !n.read).length;
  const filteredNotifs =
    notifFilter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  // Search results
  const searchResults = searchQuery.trim()
    ? startups.filter(
        (s) =>
          s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.sector.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.oneLiner.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const handleNotificationClick = (n: AppNotification) => {
    markNotificationRead(n.id);
    setNotifOpen(false);
    if (n.actionUrl) {
      router.push(n.actionUrl);
    } else if (n.startupId) {
      router.push(`/startups/${n.startupId}`);
    }
  };

  const getNotifIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'RED_FLAG':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'MENTOR_MATCH':
      case 'MENTOR_RESPONSE':
        return <Users className="h-4 w-4 text-emerald-600" />;
      case 'MENTOR_REQUEST':
        return <Sparkles className="h-4 w-4 text-blue-600" />;
      case 'DATA_REQUEST':
        return <FileText className="h-4 w-4 text-amber-500" />;
      default:
        return <TrendingUp className="h-4 w-4 text-blue-600" />;
    }
  };

  const getRoleLabel = () => {
    if (currentUser.role === 'ADMIN') return 'Portfolio Director (Admin)';
    if (currentUser.role === 'INVESTMENT_MANAGER') return 'Portfolio Head';
    return 'Portfolio Manager';
  };

  // Nav Items configured per role
  const navItems = isAdmin
    ? [
        { label: 'Overview', href: '/admin', icon: LayoutDashboard, tone: 'ocean' as Tone },
        { label: 'Portfolio', href: '/portfolio', icon: Building2, tone: 'emerald' as Tone },
        { label: 'Assessments', href: '/assessments', icon: HeartPulse, tone: 'violet' as Tone },
        { label: 'Mentor Connect', href: '/mentor-connect', icon: Network, tone: 'violet' as Tone },
        { label: 'Demo Day', href: '/demo-day', icon: Presentation, tone: 'amber' as Tone },
        { label: 'Users & Roles', href: '/admin/users', icon: Users, tone: 'ocean' as Tone },
        { label: 'Sector Intel', href: '/sectors', icon: Radar, tone: 'emerald' as Tone },
      ]
    : [
        { label: 'Portfolio', href: '/portfolio', icon: Building2, tone: 'emerald' as Tone },
        { label: 'Assessments', href: '/assessments', icon: HeartPulse, tone: 'violet' as Tone },
        { label: 'Mentor Connect', href: '/mentor-connect', icon: Network, tone: 'violet' as Tone },
        { label: 'Demo Day', href: '/demo-day', icon: Presentation, tone: 'amber' as Tone },
        {
          label: 'Submissions',
          href: '/submissions',
          icon: FileText,
          tone: 'amber' as Tone,
          badge: pendingSubmissionsCount,
        },
        { label: 'Sector Intel', href: '/sectors', icon: Radar, tone: 'emerald' as Tone },
      ];

  const isNavActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(href + '/');

  const switchRole = async (u: (typeof users)[number]) => {
    setUserMenuOpen(false);
    try {
      const supabase = createClient();
      const pwd = demoPasswords[u.role];
      const { data: authData } = await supabase.auth.signInWithPassword({
        email: u.email,
        password: pwd,
      });
      if (authData?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authData.user.id)
          .single();
        if (profile) login(userFromProfile(profile));
        else login(u);
        await hydrate();
      } else {
        login(u);
      }
    } catch {
      login(u);
    }
    if (u.role === 'ADMIN') router.push('/admin');
    else router.push('/portfolio');
  };

  const navList = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-1" aria-label="Main navigation">
      {navItems.map((item) => {
        const isActive = isNavActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? 'page' : undefined}
            className={`group/nav flex h-12 items-center gap-3 rounded-2xl pl-2 pr-3 text-sm font-medium transition-all duration-200 ${
              isActive
                ? 'bg-[image:var(--grad-brand)] text-white shadow-[0_10px_22px_-12px_rgb(29_53_87/0.75)]'
                : 'text-[#475467] hover:bg-white hover:text-[#101828] hover:shadow-[0_1px_2px_rgb(16_24_40/0.06)]'
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] transition-colors ${
                isActive ? 'bg-white/15 text-white ring-1 ring-inset ring-white/20' : TONES[item.tone].soft
              }`}
            >
              <item.icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.25 : 2} />
            </span>
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span
                className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                  isActive ? 'bg-white text-[#1D3557]' : 'bg-[image:var(--grad-rose)] text-white'
                }`}
              >
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const brand = (
    <Link href={isAdmin ? '/admin' : '/portfolio'} className="flex items-center gap-3 px-2 py-2">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[image:var(--grad-hero)] text-white shadow-[0_8px_18px_-8px_rgb(30_64_175/0.7)]">
        <TrendingUp className="h-5 w-5" aria-hidden />
      </div>
      <div className="min-w-0">
        <span className="block font-heading text-[17px] font-semibold tracking-[-0.01em] text-[#101828] leading-6">Folio OS</span>
        <span className="block text-xs text-[#667085] leading-4">FITT · IIT Delhi</span>
      </div>
    </Link>
  );

  const addStartupFab = (onClick?: () => void) => (
    <button
      onClick={() => {
        onClick?.();
        setUploadModalOpen(true);
      }}
      className="md-state inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[image:var(--grad-ocean)] text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgb(37_99_235/0.9)] transition-shadow hover:shadow-[0_14px_26px_-12px_rgb(37_99_235/0.9)]"
    >
      <Plus className="h-[18px] w-[18px]" />
      Add Startup
    </button>
  );

  return (
    <>
      {/* ── M3 Navigation drawer (standard, persistent on large screens) ── */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-[288px] flex-col gap-4 border-r border-[#EEF0F3] bg-white/70 px-4 py-4 backdrop-blur-xl overflow-y-auto">
        {brand}
        <div>{addStartupFab()}</div>
        <div className="px-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#98A2B3]">Workspace</div>
        {navList()}
        <div className="mt-auto flex items-center gap-3 rounded-2xl border border-[#EEF0F3] bg-white p-3 shadow-[0_1px_2px_rgb(16_24_40/0.04)]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[image:var(--grad-violet)] text-xs font-bold text-white">
            {currentUser.label.charAt(0)}
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-semibold text-[#101828]">{currentUser.label}</p>
            <p className="truncate text-[11px] text-[#667085]">{getRoleLabel()}</p>
          </div>
        </div>
      </aside>

      {/* ── M3 Modal navigation drawer (small screens) ── */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-md-scrim/32" onClick={() => setMobileMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[300px] max-w-[85vw] rounded-r-3xl bg-[#F8FAFC] px-4 py-4 shadow-2xl flex flex-col gap-3 overflow-y-auto animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between">
              {brand}
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="md-state h-10 w-10 rounded-full flex items-center justify-center text-md-on-surface-variant"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>{addStartupFab(() => setMobileMenuOpen(false))}</div>
            {navList(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* ── M3 Top app bar ── */}
      <header className="sticky top-0 z-50 w-full bg-[#F8FAFC]/70 backdrop-blur-xl">
        <div className="flex h-[72px] items-center gap-2 sm:gap-3 px-2 sm:px-4 lg:px-5 w-full">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden md-state h-12 w-12 rounded-full flex items-center justify-center text-md-on-surface"
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="lg:hidden font-heading text-[1.375rem] leading-7 font-semibold text-md-on-surface truncate">Folio OS</span>

          {/* M3 Search bar */}
          <div ref={searchRef} className="relative hidden md:block flex-1 max-w-[560px]">
            <div className="relative flex h-11 items-center rounded-full border border-[#E4E7EC] bg-white shadow-[0_1px_2px_rgb(16_24_40/0.04)] transition-[box-shadow,border-color] focus-within:border-[#457B9D] focus-within:shadow-[0_0_0_4px_rgb(69_123_157/0.12)]">
              <Search className="absolute left-4 h-[18px] w-[18px] text-[#344054]" />
              <input
                type="text"
                placeholder="Search startups, sectors…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                className="h-full w-full rounded-full bg-transparent pl-11 pr-16 text-[15px] text-[#101828] placeholder:text-[#667085] focus:outline-none"
              />
              {searchQuery ? (
                <button
                  onClick={() => setSearchQuery('')}
                  className="md-state absolute right-1 h-10 w-10 rounded-full flex items-center justify-center text-md-on-surface-variant"
                  aria-label="Clear search"
                >
                  <X className="h-5 w-5" />
                </button>
              ) : (
                <span className="pointer-events-none absolute right-4 hidden select-none items-center gap-0.5 sm:flex">
                  <kbd className="text-[12px] font-semibold text-[#344054]">⌘</kbd>
                  <kbd className="text-[12px] font-semibold text-[#344054]">K</kbd>
                </span>
              )}
            </div>

            {searchFocused && searchResults.length > 0 && (
              <div className="absolute top-full mt-2 left-0 w-full min-w-80 rounded-xl bg-md-surface-container-high shadow-md py-2 z-50 max-h-96 overflow-y-auto">
                <div className="px-4 py-2 text-sm font-medium tracking-[0.007em] text-md-on-surface-variant">
                  Startups ({searchResults.length})
                </div>
                {searchResults.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => {
                      router.push(`/startups/${s.id}`);
                      setSearchFocused(false);
                      setSearchQuery('');
                    }}
                    className="md-state px-4 py-2 min-h-14 cursor-pointer flex items-center justify-between gap-3 text-md-on-surface"
                  >
                    <div className="min-w-0">
                      <div className="text-base tracking-[0.031em] truncate">{s.name}</div>
                      <div className="text-sm tracking-[0.018em] text-md-on-surface-variant truncate">{s.oneLiner}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge variant="outline">{s.sector}</Badge>
                      <Badge
                        className={
                          s.investibility?.grade === 'A+' || s.investibility?.grade === 'A'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-amber-100 text-amber-800'
                        }
                      >
                        {s.investibility ? `Grade ${s.investibility.grade}` : `TRL ${s.trl}`}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Date pill */}
            <span className="hidden lg:inline-flex h-11 items-center gap-2 rounded-full border border-[#ECEEF1] bg-white px-4 text-[13px] font-medium text-[#344054]">
              <CalendarDays className="h-4 w-4 text-[var(--tint-violet-fg)]" />
              {new Date(TODAY).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
            <span className="mx-1 hidden h-6 w-px bg-[#E4E7EC] lg:block" aria-hidden="true" />
            {/* Add Startup — compact filled button on small screens */}
            <Button onClick={() => setUploadModalOpen(true)} className="lg:hidden" size="icon" aria-label="Add Startup">
              <Plus className="h-5 w-5" />
            </Button>

            {/* Notifications — M3 standard icon button with badge */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className={`md-state relative h-11 w-11 rounded-full border border-[#ECEEF1] bg-white flex items-center justify-center ${
                  notifOpen ? 'text-[#101828] shadow-[0_0_0_4px_rgb(69_123_157/0.12)]' : 'text-[#344054]'
                }`}
                aria-label="Open notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[image:var(--grad-rose)] px-1 text-[10px] font-bold leading-none text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[22rem] sm:w-[26rem] rounded-xl bg-md-surface-container shadow-md z-50 overflow-hidden animate-in fade-in-50 zoom-in-95 duration-150">
                  <div className="px-4 pt-4 pb-2 flex items-center justify-between">
                    <span className="font-heading text-[1.375rem] leading-7 font-medium text-md-on-surface">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllNotificationsRead}
                        className="md-state h-10 px-3 rounded-full text-sm font-medium tracking-[0.007em] text-md-primary flex items-center gap-1.5"
                      >
                        <CheckCheck className="h-[18px] w-[18px]" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* M3 filter chips */}
                  <div className="flex gap-2 px-4 pb-3">
                    {(['all', 'unread'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setNotifFilter(f)}
                        className={`md-state h-8 px-4 rounded-sm text-sm font-medium tracking-[0.007em] flex items-center gap-2 border ${
                          notifFilter === f
                            ? 'bg-md-secondary-container text-md-on-secondary-container border-transparent'
                            : 'border-md-outline-variant text-md-on-surface-variant'
                        }`}
                      >
                        {notifFilter === f && <CheckCheck className="h-[18px] w-[18px]" />}
                        {f === 'all' ? `All (${notifications.length})` : `Unread (${unreadCount})`}
                      </button>
                    ))}
                  </div>

                  <div className="max-h-96 overflow-y-auto border-t border-md-outline-variant">
                    {filteredNotifs.length === 0 ? (
                      <div className="py-10 text-center text-sm text-md-on-surface-variant">
                        No {notifFilter === 'unread' ? 'unread' : ''} notifications
                      </div>
                    ) : (
                      filteredNotifs.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => handleNotificationClick(n)}
                          className={`md-state px-4 py-3 cursor-pointer flex items-start gap-4 text-md-on-surface ${
                            !n.read ? 'bg-md-primary/[0.06]' : ''
                          }`}
                        >
                          <div className="mt-0.5 h-10 w-10 rounded-full bg-md-surface-container-highest flex items-center justify-center shrink-0">
                            {getNotifIcon(n.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-base tracking-[0.031em] truncate ${!n.read ? 'font-medium' : ''}`}>
                                {n.title}
                              </span>
                              {!n.read && <span className="h-2 w-2 rounded-full bg-md-primary shrink-0" />}
                            </div>
                            <p className="text-sm tracking-[0.018em] text-md-on-surface-variant mt-0.5 line-clamp-2">
                              {n.message}
                            </p>
                            <div className="flex items-center justify-between mt-1 text-xs tracking-[0.033em] text-md-on-surface-variant">
                              <span>
                                {new Date(n.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              {n.actionUrl && (
                                <span className="text-md-primary font-medium flex items-center gap-1">
                                  View <ExternalLink className="h-3 w-3" />
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Account — avatar with M3 menu */}
            <div ref={userMenuRef} className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="md-state flex items-center gap-2.5 rounded-full border border-[#E4E7EC] bg-white pl-1 pr-1 md:pr-3.5 h-11 text-[#101828] shadow-[0_1px_2px_rgb(16_24_40/0.04)] shrink-0"
                aria-label="Account menu"
              >
                <div className="h-9 w-9 rounded-full bg-[image:var(--grad-violet)] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {currentUser.label.charAt(0)}
                </div>
                <div className="hidden md:flex flex-col text-left leading-tight">
                  <span className="text-[13px] font-semibold truncate max-w-[140px]">{currentUser.label}</span>
                  <span className="text-[11px] text-[#667085] whitespace-nowrap">{getRoleLabel()}</span>
                </div>
                <ChevronDown className="hidden md:block h-4 w-4 text-[#98A2B3] shrink-0" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xs bg-md-surface-container shadow-md py-2 z-50">
                  <div className="px-4 py-3 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[image:var(--grad-violet)] text-white flex items-center justify-center text-base font-semibold shrink-0">
                      {currentUser.label.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base tracking-[0.031em] text-md-on-surface truncate">{currentUser.label}</p>
                      <p className="text-sm tracking-[0.018em] text-md-on-surface-variant truncate">{currentUser.email}</p>
                    </div>
                  </div>
                  <div className="px-4 pb-2">
                    <Badge variant="outline">{currentUser.role.replace(/_/g, ' ')}</Badge>
                  </div>

                  {process.env.NEXT_PUBLIC_DEMO_MODE !== 'false' && (
                    <>
                      <div className="my-2 h-px bg-md-outline-variant" />
                      <div className="px-4 py-2 text-xs font-medium tracking-[0.042em] text-md-on-surface-variant">
                        Switch role (demo mode)
                      </div>
                      {users.slice(0, 3).map((u) => (
                        <button
                          key={u.id}
                          onClick={() => switchRole(u)}
                          className={`md-state w-full min-h-12 px-4 flex items-center justify-between gap-3 text-left text-sm tracking-[0.018em] ${
                            currentUser.id === u.id
                              ? 'bg-md-secondary-container text-md-on-secondary-container'
                              : 'text-md-on-surface'
                          }`}
                        >
                          <span className="truncate">{u.label}</span>
                          {currentUser.id === u.id && <UserCheck className="h-5 w-5" />}
                        </button>
                      ))}
                    </>
                  )}

                  <div className="my-2 h-px bg-md-outline-variant" />
                  <Link
                    href="/portfolio"
                    onClick={() => setUserMenuOpen(false)}
                    className="md-state flex items-center gap-3 min-h-12 px-4 text-sm tracking-[0.018em] text-md-on-surface"
                  >
                    <Building2 className="h-5 w-5 text-md-on-surface-variant" />
                    Portfolio Overview
                  </Link>
                  <Link
                    href="/mentor-connect"
                    onClick={() => setUserMenuOpen(false)}
                    className="md-state flex items-center gap-3 min-h-12 px-4 text-sm tracking-[0.018em] text-md-on-surface"
                  >
                    <Users className="h-5 w-5 text-md-on-surface-variant" />
                    Mentor Connect
                  </Link>
                  <div className="my-2 h-px bg-md-outline-variant" />
                  <button
                    onClick={() => {
                      logout();
                      router.push('/login');
                    }}
                    className="md-state flex items-center gap-3 w-full min-h-12 px-4 text-sm tracking-[0.018em] text-md-error text-left"
                  >
                    <LogOut className="h-5 w-5" />
                    Switch Account / Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Startup Upload & Ingestion Modal */}
      {uploadModalOpen && (
        <StartupUploadModal
          isOpen={uploadModalOpen}
          onClose={() => setUploadModalOpen(false)}
          defaultManagerId={currentUser.role === 'INVESTMENT_MANAGER' ? currentUser.id : undefined}
          defaultAssociateId={currentUser.role === 'INVESTMENT_ASSOCIATE' ? currentUser.id : undefined}
        />
      )}
    </>
  );
}
