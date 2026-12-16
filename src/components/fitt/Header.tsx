import { useRef, useState } from 'react';
import { Startup, User } from '@/types';
import { useStore } from '@/store';
import { parseStartupExcel, generateStartupExcel } from '@/lib/excelService';
import { computeInvestibilityScore, generateAIAnalysis } from '@/lib/aiAnalysis';
import { toast } from 'sonner';
import { Upload, Download, RefreshCw, BadgeCheck, Globe, UserRound, UsersRound, CalendarCheck, RotateCcw, Pin } from 'lucide-react';
import { usePrefsStore, useUserPrefs } from '@/store/prefs';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { TonePill, ToneAvatar } from '@/lib/tones';
import { monthLabel, SECTOR_LABELS, STAGE_LABELS } from './helpers';

function displayDomain(url?: string) {
  if (!url) return null;
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

export function Header({ startup, manager, associate }: { startup: Startup; manager?: User; associate?: User }) {
  const { updateStartup, currentUser } = useStore();
  const prefs = useUserPrefs(currentUser?.id);
  const togglePin = usePrefsStore((st) => st.togglePin);
  const isPinned = prefs.pinned.includes(startup.id);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [syncing, setSyncing] = useState(false);

  const tracker = startup.fittTracker;
  if (!tracker) return null;
  const redFlagCount = tracker.redFlags.filter(f => f.value).length;
  const lastCheckin = tracker.monthlyCheckins[tracker.monthlyCheckins.length - 1];
  const lastReview = tracker.sixMonthReviews[tracker.sixMonthReviews.length - 1];
  const domain = displayDomain(startup.website);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSyncing(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer;
        const parsed = parseStartupExcel(buffer, startup);
        const updated: Startup = {
          ...startup,
          ...parsed,
          fittTracker: parsed.fittTracker || startup.fittTracker,
        };
        updated.investibility = computeInvestibilityScore(updated);
        updated.aiAnalysis = generateAIAnalysis(updated);
        const res = await updateStartup(updated);
        if (res?.error) {
          toast.error(`Failed to sync startup Excel: ${res.error}`);
          return;
        }
        toast.success(`Excel synced for ${startup.name}! Data and AI Diagnostics updated.`);
      } catch (err) {
        console.error('Failed to parse Excel:', err);
        toast.error('Failed to parse Excel file');
      } finally {
        setSyncing(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleExportExcel = () => {
    try {
      const buffer = generateStartupExcel(startup);
      const blob = new Blob([buffer as Uint8Array<ArrayBuffer>], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${startup.name.replace(/\s+/g, '_')}_FITT_Tracker.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Downloaded latest Excel data sheet');
    } catch (err) {
      console.error(err);
      toast.error('Failed to export Excel');
    }
  };

  return (
    <header className="relative overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-surface shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-18px_rgb(16_24_40/0.18)]">
      {/* Thin brand edge + a soft violet bloom, so the profile card reads as the page header */}
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[image:var(--grad-hero)]" />
      <span aria-hidden className="pointer-events-none absolute -right-28 -top-32 h-72 w-72 rounded-full bg-[#8B5CF6]/10 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -top-28 right-1/3 h-56 w-56 rounded-full bg-[#0EA5E9]/[0.07] blur-3xl" />

      <div className="relative flex flex-col gap-5 px-5 pb-5 pt-6 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <ToneAvatar
            name={startup.name}
            square
            size="lg"
            className="h-14 w-14 rounded-[16px] text-base shadow-[var(--shadow-tone)]"
          />
          <div className="min-w-0">
            <h1 className="font-heading text-[1.625rem] font-semibold leading-tight tracking-[-0.035em] text-ink-900 sm:text-[1.875rem]">
              {startup.name}
            </h1>
            <p className="mt-1 max-w-3xl text-[14px] leading-relaxed text-ink-500">{startup.oneLiner}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <TonePill tone="ocean">{SECTOR_LABELS[startup.sector] || startup.sector}</TonePill>
              {tracker.baseline.tags.map(t => <TonePill tone="neutral" key={t}>{t}</TonePill>)}
              <TonePill tone="violet">TRL {startup.trl}</TonePill>
              <TonePill tone="ocean">{STAGE_LABELS[startup.stage] || startup.stage}</TonePill>
              {tracker.baseline.dpiitRecognised && (
                <TonePill tone="emerald">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
                  DPIIT recognised
                </TonePill>
              )}
              {domain && (
                <TonePill tone="neutral">
                  <Globe className="h-3.5 w-3.5" aria-hidden />
                  {domain}
                </TonePill>
              )}
            </div>
          </div>
        </div>

        {/* Action buttons for live Excel update and export */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {currentUser && (
            <Button
              size="sm"
              variant="outline"
              aria-pressed={isPinned}
              title={isPinned ? 'Unpin from your dashboard' : 'Pin to your dashboard'}
              onClick={() => {
                const now = togglePin(currentUser.id, startup.id);
                toast.success(now ? `Pinned ${startup.name} to your dashboard` : `Unpinned ${startup.name}`);
              }}
              className={cn(isPinned && 'border-[var(--tint-amber-ring)] bg-[var(--tint-amber-bg)] text-[var(--tint-amber-fg)] hover:bg-[var(--tint-amber-bg)] hover:text-[var(--tint-amber-fg)]')}
            >
              <Pin className={cn(isPinned && 'fill-current')} />
              {isPinned ? 'Pinned' : 'Pin'}
            </Button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
          <Button size="sm" onClick={() => fileInputRef.current?.click()} disabled={syncing}>
            {syncing ? <RefreshCw className="animate-spin" /> : <Upload />}
            {syncing ? 'Syncing...' : 'Update via Excel (.xlsx)'}
          </Button>
          <Button size="sm" variant="outline" onClick={handleExportExcel}>
            <Download />
            Export Excel
          </Button>
        </div>
      </div>

      <div className="relative flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-ink-50 bg-ink-25 px-5 py-3 text-[13px] text-ink-500 sm:px-6">
        <span className="inline-flex items-center gap-1.5">
          <UserRound className="h-3.5 w-3.5 text-ink-400" aria-hidden />
          Portfolio Head: <b className="font-semibold text-ink-900">{manager?.label || 'Unassigned'}</b>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <UsersRound className="h-3.5 w-3.5 text-ink-400" aria-hidden />
          Portfolio Manager: <b className="font-semibold text-ink-900">{associate?.label || 'To be assigned'}</b>
        </span>
        {lastCheckin && (
          <span className="inline-flex items-center gap-1.5">
            <CalendarCheck className="h-3.5 w-3.5 text-ink-400" aria-hidden />
            Last check-in: {monthLabel(lastCheckin.month)}
          </span>
        )}
        {lastReview && (
          <span className="inline-flex items-center gap-1.5">
            <RotateCcw className="h-3.5 w-3.5 text-ink-400" aria-hidden />
            Review cycle: {lastReview.cycle}
          </span>
        )}
        <TonePill tone="rose" dot className="sm:ml-auto">
          {redFlagCount} of {tracker.redFlags.length} red flags
        </TonePill>
      </div>
    </header>
  );
}
