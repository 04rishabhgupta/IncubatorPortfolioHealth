'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useTheme } from 'next-themes';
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
  Menu,
  UserCheck,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TONES, chipClass } from '@/lib/tones';
import { cn } from '@/lib/utils';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { navItemsFor, modKeyLabel } from '@/components/layout/nav';
import { InviteStaffModal } from '@/components/admin/InviteStaffModal';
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
    submissions,
  } = useStore();

  const { theme, setTheme } = useTheme();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const [modKey, setModKey] = useState('⌘');
  useEffect(() => setModKey(modKeyLabel()), []);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ⌘K / Ctrl+K toggles the command palette anywhere in the authenticated app.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setNotifOpen(false);
        setUserMenuOpen(false);
        setPaletteOpen((o) => !o);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const openUpload = useCallback(() => setUploadModalOpen(true), []);
  const openInvite = useCallback(() => setInviteOpen(true), []);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'ADMIN';
  const pendingSubmissionsCount = submissions.filter((s) => s.status === 'PENDING_REVIEW').length;
  const unreadCount = notifications.filter((n) => !n.read).length;
  const filteredNotifs =
    notifFilter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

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

  // Nav items per role (shared with the command palette)
  const navItems = navItemsFor(currentUser.role, pendingSubmissionsCount);

  const isNavActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(href + '/');

  // Seed users carry demo ids while the signed-in user has a Supabase id, so match by email.
  const isMe = (u: (typeof users)[number]) => currentUser.id === u.id || currentUser.email.toLowerCase() === u.email.toLowerCase();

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
                : 'text-ink-600 hover:bg-surface hover:text-ink-900 hover:shadow-[0_1px_2px_rgb(16_24_40/0.06)]'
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
        <span className="block font-heading text-[17px] font-semibold tracking-[-0.01em] text-ink-900 leading-6">Folio OS</span>
        <span className="block text-xs text-ink-500 leading-4">FITT · IIT Delhi</span>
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
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-[288px] flex-col gap-4 border-r border-ink-50 bg-surface/70 px-4 py-4 backdrop-blur-xl overflow-y-auto">
        {brand}
        <div>{addStartupFab()}</div>
        <div className="px-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">Workspace</div>
        {navList()}
        <div className="mt-auto flex items-center gap-3 rounded-2xl border border-ink-50 bg-surface p-3 shadow-[0_1px_2px_rgb(16_24_40/0.04)]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[image:var(--grad-violet)] text-xs font-bold text-white">
            {currentUser.label.charAt(0)}
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-semibold text-ink-900">{currentUser.label}</p>
            <p className="truncate text-[11px] text-ink-500">{getRoleLabel()}</p>
          </div>
        </div>
      </aside>

      {/* ── M3 Modal navigation drawer (small screens) ── */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-md-scrim/32" onClick={() => setMobileMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[300px] max-w-[85vw] rounded-r-3xl bg-ink-25 px-4 py-4 shadow-2xl flex flex-col gap-3 overflow-y-auto animate-in slide-in-from-left duration-200">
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
      <header className="sticky top-0 z-50 w-full bg-ink-25/70 backdrop-blur-xl">
        <div className="flex h-[72px] items-center gap-2 sm:gap-3 px-2 sm:px-4 lg:px-5 w-full">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden md-state h-12 w-12 rounded-full flex items-center justify-center text-md-on-surface"
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="lg:hidden font-heading text-[1.375rem] leading-7 font-semibold text-md-on-surface truncate">Folio OS</span>

          {/* Search: opens the command palette (also ⌘K / Ctrl+K) */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-haspopup="dialog"
            aria-keyshortcuts="Meta+K Control+K"
            className="group/search relative hidden h-11 max-w-[560px] flex-1 items-center rounded-full border border-ink-200 bg-surface pl-11 pr-4 text-left shadow-[0_1px_2px_rgb(16_24_40/0.04)] transition-[box-shadow,border-color] hover:border-ink-300 focus-visible:border-[#457B9D] focus-visible:shadow-[0_0_0_4px_rgb(69_123_157/0.16)] focus-visible:outline-none md:flex"
          >
            <Search className="absolute left-4 h-[18px] w-[18px] text-ink-500 group-hover/search:text-ink-700" aria-hidden />
            <span className="flex-1 truncate text-[15px] text-ink-500">Search startups, sectors, pages…</span>
            <span className="hidden select-none items-center gap-1 sm:flex" aria-hidden>
              <kbd className="rounded-md border border-ink-200 bg-ink-25 px-1.5 py-0.5 font-sans text-[11px] font-semibold text-ink-600">{modKey}</kbd>
              <kbd className="rounded-md border border-ink-200 bg-ink-25 px-1.5 py-0.5 font-sans text-[11px] font-semibold text-ink-600">K</kbd>
            </span>
          </button>

          <div className="ml-auto flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Date pill */}
            <span className="hidden lg:inline-flex h-11 items-center gap-2 rounded-full border border-ink-100 bg-surface px-4 text-[13px] font-medium text-ink-700">
              <CalendarDays className="h-4 w-4 text-[var(--tint-violet-fg)]" />
              {new Date(TODAY).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
            <span className="mx-1 hidden h-6 w-px bg-ink-200 lg:block" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="md:hidden md-state h-11 w-11 rounded-full border border-ink-100 bg-surface flex items-center justify-center text-ink-700"
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>
            {/* Add Startup — compact filled button on small screens */}
            <Button onClick={() => setUploadModalOpen(true)} className="lg:hidden" size="icon" aria-label="Add Startup">
              <Plus className="h-5 w-5" />
            </Button>

            {/* Notifications — M3 standard icon button with badge */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className={`md-state relative h-11 w-11 rounded-full border border-ink-100 bg-surface flex items-center justify-center ${
                  notifOpen ? 'text-ink-900 shadow-[0_0_0_4px_rgb(69_123_157/0.12)]' : 'text-ink-700'
                }`}
                aria-label="Open notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-surface bg-[image:var(--grad-rose)] px-1 text-[10px] font-bold leading-none text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[22rem] sm:w-[26rem] overflow-hidden rounded-2xl bg-surface shadow-[0_24px_48px_-16px_rgb(16_24_40/0.35)] ring-1 ring-ink-200 z-50 animate-in fade-in-50 zoom-in-95 duration-150">
                  <div className="flex items-center justify-between px-4 pb-2 pt-4">
                    <span className="font-heading text-lg font-semibold tracking-[-0.02em] text-ink-900">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllNotificationsRead}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[var(--tint-ocean-fg)] transition-colors hover:bg-[var(--tint-ocean-bg)]"
                      >
                        <CheckCheck className="h-4 w-4" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="flex gap-1.5 px-4 pb-3">
                    {(['all', 'unread'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setNotifFilter(f)}
                        aria-pressed={notifFilter === f}
                        className={chipClass(notifFilter === f)}
                      >
                        {f === 'all' ? `All (${notifications.length})` : `Unread (${unreadCount})`}
                      </button>
                    ))}
                  </div>

                  <div className="max-h-96 overflow-y-auto border-t border-ink-100">
                    {filteredNotifs.length === 0 ? (
                      <div className="py-10 text-center text-sm text-ink-500">
                        No {notifFilter === 'unread' ? 'unread ' : ''}notifications
                      </div>
                    ) : (
                      filteredNotifs.map((n) => (
                        <button
                          type="button"
                          key={n.id}
                          onClick={() => handleNotificationClick(n)}
                          className={cn(
                            'flex w-full items-start gap-3 border-b border-ink-50 px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-ink-25',
                            !n.read && 'bg-[var(--tint-ocean-bg)]/60',
                          )}
                        >
                          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-50">
                            {getNotifIcon(n.type)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className={cn('truncate text-sm text-ink-900', !n.read && 'font-semibold')}>{n.title}</span>
                              {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-[#2563EB]" aria-label="Unread" />}
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-500">{n.message}</p>
                            <div className="mt-1 flex items-center justify-between text-xs text-ink-400">
                              <span>
                                {new Date(n.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              {n.actionUrl && (
                                <span className="flex items-center gap-1 font-medium text-[var(--tint-ocean-fg)]">
                                  View <ExternalLink className="h-3 w-3" />
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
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
                className="md-state flex items-center gap-2.5 rounded-full border border-ink-200 bg-surface pl-1 pr-1 md:pr-3.5 h-11 text-ink-900 shadow-[0_1px_2px_rgb(16_24_40/0.04)] shrink-0"
                aria-label="Account menu"
              >
                <div className="h-9 w-9 rounded-full bg-[image:var(--grad-violet)] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {currentUser.label.charAt(0)}
                </div>
                <div className="hidden md:flex flex-col text-left leading-tight">
                  <span className="text-[13px] font-semibold truncate max-w-[140px]">{currentUser.label}</span>
                  <span className="text-[11px] text-ink-500 whitespace-nowrap">{getRoleLabel()}</span>
                </div>
                <ChevronDown className="hidden md:block h-4 w-4 text-ink-400 shrink-0" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl bg-surface py-2 shadow-[0_24px_48px_-16px_rgb(16_24_40/0.35)] ring-1 ring-ink-200 z-50 animate-in fade-in-50 zoom-in-95 duration-150">
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[image:var(--grad-violet)] text-base font-semibold text-white">
                      {currentUser.label.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-900">{currentUser.label}</p>
                      <p className="truncate text-[13px] text-ink-500">{currentUser.email}</p>
                    </div>
                  </div>
                  <div className="px-4 pb-2">
                    <Badge variant="outline">{currentUser.role.replace(/_/g, ' ')}</Badge>
                  </div>

                  <div className="my-2 h-px bg-ink-100" />
                  <div className="px-4 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400" id="theme-label">
                    Appearance
                  </div>
                  <div role="radiogroup" aria-labelledby="theme-label" className="mx-3 mb-1 grid grid-cols-3 gap-1 rounded-xl bg-ink-50 p-1">
                    {([
                      { v: 'light', label: 'Light', Icon: Sun },
                      { v: 'dark', label: 'Dark', Icon: Moon },
                      { v: 'system', label: 'System', Icon: Monitor },
                    ] as const).map(({ v, label, Icon }) => {
                      const on = (theme ?? 'light') === v;
                      return (
                        <button
                          key={v}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => setTheme(v)}
                          className={cn(
                            'inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-medium transition-colors',
                            on ? 'bg-surface text-ink-900 shadow-[0_1px_3px_rgb(16_24_40/0.12)] ring-1 ring-ink-200' : 'text-ink-500 hover:text-ink-900',
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden />
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {process.env.NEXT_PUBLIC_DEMO_MODE !== 'false' && (
                    <>
                      <div className="my-2 h-px bg-ink-100" />
                      <div className="px-4 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">
                        Switch role (demo mode)
                      </div>
                      {users.slice(0, 3).map((u) => (
                        <button
                          key={u.id}
                          onClick={() => switchRole(u)}
                          className={cn(
                            'flex min-h-11 w-full items-center justify-between gap-3 px-4 text-left text-sm transition-colors',
                            isMe(u)
                              ? 'bg-[var(--tint-ocean-bg)] font-medium text-[var(--tint-ocean-fg)]'
                              : 'text-ink-700 hover:bg-ink-25 hover:text-ink-900',
                          )}
                        >
                          <span className="truncate">{u.label}</span>
                          {isMe(u) && <UserCheck className="h-[18px] w-[18px]" />}
                        </button>
                      ))}
                    </>
                  )}

                  <div className="my-2 h-px bg-ink-100" />
                  <Link
                    href="/portfolio"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex min-h-11 items-center gap-3 px-4 text-sm text-ink-700 transition-colors hover:bg-ink-25 hover:text-ink-900"
                  >
                    <Building2 className="h-[18px] w-[18px] text-ink-400" />
                    Portfolio Overview
                  </Link>
                  <Link
                    href="/mentor-connect"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex min-h-11 items-center gap-3 px-4 text-sm text-ink-700 transition-colors hover:bg-ink-25 hover:text-ink-900"
                  >
                    <Users className="h-[18px] w-[18px] text-ink-400" />
                    Mentor Connect
                  </Link>
                  <div className="my-2 h-px bg-ink-100" />
                  <button
                    onClick={() => {
                      logout();
                      router.push('/login');
                    }}
                    className="flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm text-[var(--tint-rose-fg)] transition-colors hover:bg-[var(--tint-rose-bg)]"
                  >
                    <LogOut className="h-[18px] w-[18px]" />
                    Switch Account / Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} onAddStartup={openUpload} onInviteStaff={openInvite} />
      {isAdmin && <InviteStaffModal open={inviteOpen} onOpenChange={setInviteOpen} />}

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
