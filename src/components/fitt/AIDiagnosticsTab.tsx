'use client';

import React, { useRef, useState } from 'react';
import { Startup, MonthlyMetrics } from '@/types';
import { useStore } from '@/store';
import { parseStartupExcel, generateStartupExcel } from '@/lib/excelService';
import styles from './fitt.module.css';
import { cx } from './helpers';
import { computeInvestibilityScore, generateAIAnalysis, detectRedFlags } from '@/lib/aiAnalysis';
import { uploadAuditExcelAction } from '@/app/actions/storage';
import { recomputeStartupAiAnalysisAction } from '@/app/actions/aiAnalysis';
import { Sparkles, ShieldAlert, AlertTriangle, CheckCircle, Award, FileSpreadsheet, FileText, ListChecks, Upload, Download, RefreshCw, Cpu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ToneIcon } from '@/lib/tones';
import { SectionTitle } from './SectionTitle';
import { toast } from 'sonner';

export function AIDiagnosticsTab({ startup, metrics }: { startup: Startup; metrics?: MonthlyMetrics[] }) {
  const { updateStartup } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [syncing, setSyncing] = useState(false);
  const [recomputingAi, setRecomputingAi] = useState(false);

  const investibility = startup.investibility || computeInvestibilityScore(startup, metrics);
  const redFlags = startup.aiAnalysis?.redFlags || detectRedFlags(startup, metrics);
  const aiAnalysis = startup.aiAnalysis || generateAIAnalysis(startup, metrics);

  const b = investibility.breakdown;

  const handleRecomputeAi = async () => {
    setRecomputingAi(true);
    try {
      const res = await recomputeStartupAiAnalysisAction(startup.id);
      if (res.error) {
        toast.error(`AI recomputation failed: ${res.error}`);
      } else {
        toast.success('Deep AI diagnostics and investibility recomputed and saved!');
      }
    } catch {
      toast.error('Failed to run AI diagnostics');
    } finally {
      setRecomputingAi(false);
    }
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSyncing(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer;
        const parsed = parseStartupExcel(buffer, startup);
        const updatedStartup: Startup = {
          ...startup,
          ...parsed,
          fittTracker: parsed.fittTracker || startup.fittTracker,
        };
        // Automatically re-calculate AI investibility & red flags from new Excel data
        updatedStartup.investibility = computeInvestibilityScore(updatedStartup, metrics);
        updatedStartup.aiAnalysis = generateAIAnalysis(updatedStartup, metrics);

        // Archive to private storage for auditing
        try {
          const formData = new FormData();
          formData.append('startupId', startup.id);
          formData.append('file', file);
          await uploadAuditExcelAction(formData);
        } catch (uploadErr) {
          console.warn('Storage audit upload failed:', uploadErr);
        }

        const res = await updateStartup(updatedStartup);
        if (res?.error) {
          toast.error(`Failed to update startup: ${res.error}`);
          return;
        }
        toast.success(`Excel data updated and archived! AI Diagnostics recalculated.`);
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
      a.download = `${startup.name.replace(/\s+/g, '_')}_AI_Report.xlsx`;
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

  const subScores: [string, number, number][] = [
    ['Team', b.teamScore, 20],
    ['Market', b.marketScore, 25],
    ['Technology & IP', b.technologyScore, 20],
    ['Traction', b.tractionScore, 15],
  ];

  return (
    <section className={styles.panel}>
      {/* Live Excel Sync & Recalculation Bar */}
      <div className={cx(styles.card, 'flex flex-wrap items-center justify-between gap-4')}>
        <div className="flex min-w-0 flex-1 basis-[320px] items-center gap-3">
          <ToneIcon tone="violet" icon={FileSpreadsheet} gradient size="sm" />
          <div className="min-w-0">
            <b className="block font-heading text-[15px] font-semibold tracking-[-0.01em] text-[#101828]">Live Excel Sync & AI Diagnostic Recalculation</b>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#667085]">
              Upload or update any parameter sheet (.xlsx) to automatically refresh investibility scores, red flags, and metrics in real-time.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleExcelUpload}
            style={{ display: 'none' }}
          />
          <Button size="sm" variant="violet" onClick={() => fileInputRef.current?.click()} disabled={syncing}>
            {syncing ? <RefreshCw className="animate-spin" /> : <Upload />}
            {syncing ? 'Re-analyzing Excel...' : 'Upload Updated Excel (.xlsx)'}
          </Button>
          <Button size="sm" variant="outline" onClick={handleExportExcel}>
            <Download />
            Export Current Sheet
          </Button>
          <Button size="sm" variant="outline" onClick={handleRecomputeAi} disabled={recomputingAi}>
            {recomputingAi ? <RefreshCw className="animate-spin" /> : <Cpu className="text-[#7C3AED]" />}
            {recomputingAi ? 'Recomputing AI...' : 'Re-run Deep AI Diagnostics'}
          </Button>
        </div>
      </div>

      {/* Top Investibility Hero */}
      <div className="relative isolate overflow-hidden rounded-[var(--card-radius)] bg-[image:var(--grad-violet)] p-6 text-white shadow-[0_20px_40px_-24px_rgb(91_33_182/0.7)] sm:p-7">
        <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-white/15 blur-3xl" />
        <span aria-hidden className="pointer-events-none absolute -bottom-28 left-1/4 -z-10 h-64 w-64 rounded-full bg-[#0EA5E9]/25 blur-3xl" />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-25"
          style={{
            backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.45) 1px, transparent 1px)',
            backgroundSize: '16px 16px',
            maskImage: 'linear-gradient(to left, black, transparent 65%)',
            WebkitMaskImage: 'linear-gradient(to left, black, transparent 65%)',
          }}
        />
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 max-w-[640px] flex-1 basis-[300px]">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/15 ring-1 ring-inset ring-white/25 backdrop-blur-sm">
                <Sparkles className="h-4 w-4" aria-hidden />
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/85">AI Investibility Evaluation</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="font-heading text-[2.75rem] font-semibold leading-none tracking-[-0.04em] tabular-nums">{investibility.total}/100</span>
              <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-semibold ring-1 ring-inset ring-white/30">Grade {investibility.grade}</span>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-white/85">{investibility.recommendation}</p>
          </div>

          <div className="grid w-full grid-cols-2 gap-2.5 sm:w-auto sm:min-w-[300px]">
            {subScores.map(([label, score, max]) => (
              <div key={label} className="rounded-2xl bg-white/[0.12] px-3.5 py-3 ring-1 ring-inset ring-white/20 backdrop-blur-sm">
                <span className="block text-[11px] font-medium text-white/75">{label}</span>
                <b className="font-heading text-lg font-semibold tabular-nums">{score}/{max}</b>
                <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/20">
                  <span className="block h-full rounded-full bg-white" style={{ width: `${Math.max(0, Math.min(100, (score / max) * 100))}%` }} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid: Red Flags vs Strengths */}
      <div className={cx(styles.grid, styles.g2)}>
        {/* Red flags */}
        <div className={styles.card}>
          <SectionTitle icon={ShieldAlert} tone="rose">Active AI Red Flags ({redFlags.length})</SectionTitle>
          {redFlags.length === 0 ? (
            <div className="rounded-xl bg-[var(--tint-emerald-bg)] px-3 py-2.5 text-[13px] text-[var(--tint-emerald-fg)] ring-1 ring-inset ring-[var(--tint-emerald-ring)]">
              No critical red flags currently flagged by the diagnostic system.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {redFlags.map((flag, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl bg-[var(--tint-rose-bg)] px-3 py-2.5 text-[12.5px] leading-snug text-[var(--tint-rose-fg)] ring-1 ring-inset ring-[var(--tint-rose-ring)]"
                >
                  <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>{flag}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Strengths & Competitive Moats */}
        <div className={styles.card}>
          <SectionTitle icon={Award} tone="emerald">Core Strengths & Competitive Moats</SectionTitle>
          <div className="flex flex-col gap-2">
            {investibility.strengths.map((str, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 rounded-xl bg-[var(--tint-emerald-bg)] px-3 py-2.5 text-[12.5px] leading-snug text-[var(--tint-emerald-fg)] ring-1 ring-inset ring-[var(--tint-emerald-ring)]"
              >
                <CheckCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{str}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Automated Thesis & Recommended Actions */}
      <div className={cx(styles.grid, styles.g2e)}>
        <div className={styles.card}>
          <SectionTitle icon={FileText} tone="violet">Automated Investment Thesis</SectionTitle>
          <p className="text-[13.5px] leading-relaxed text-[#344054]">{aiAnalysis.thesis}</p>
          <div className="mt-4 border-t border-[#F0F2F5] pt-3 text-xs text-[#667085]">
            Last evaluated on: <b className="font-semibold text-[#344054]">{aiAnalysis.lastAnalyzed}</b> by Folio OS Deeptech Diagnostic Engine
          </div>
        </div>

        <div className={styles.card}>
          <SectionTitle icon={ListChecks} tone="violet">Recommended PM / Associate Action Plan</SectionTitle>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {aiAnalysis.actionItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-[13px] leading-snug text-[#344054]">
                <span aria-hidden className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B5CF6] ring-[3px] ring-[var(--tint-violet-bg)]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
