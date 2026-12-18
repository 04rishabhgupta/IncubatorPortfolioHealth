'use client';

import { toast } from 'sonner';
import { generateStartupExcel } from '@/lib/excelService';
import { plural } from '@/lib/utils';
import type { PortfolioItem } from '@/lib/portfolioRows';
import type { Startup } from '@/types';

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function csvCell(v: string | number) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV of the directory rows as shown (financials and milestones included, though the table hides them). */
export function downloadPortfolioCsv(items: PortfolioItem[], fileName: string) {
  const header = ['Startup', 'Sector', 'Stage', 'TRL', 'Health', 'Band', 'Investibility', 'Runway (months)', 'Cash', 'Net burn / mo', 'Revenue / mo', 'Red flags', 'Critical flags', 'Milestones done', 'Milestones overdue'];
  const rows = items.map((i) => [
    i.startup.name,
    i.startup.sector,
    i.startup.stage,
    i.startup.trl,
    i.health?.total ?? '',
    i.health?.band ?? '',
    i.investibility?.total ?? '',
    i.runway.months === null ? '' : i.runway.months.toFixed(1),
    i.cash,
    i.burn,
    i.revenue,
    i.flags.length,
    i.criticalFlags,
    `${i.milestones.done}/${i.milestones.total}`,
    i.milestones.overdue,
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
  download(new Blob([csv], { type: 'text/csv;charset=utf-8' }), fileName);
  toast.success(`Exported ${plural(items.length, 'startup')} to CSV`);
}

/** The FITT tracker workbook for one startup. */
export function downloadStartupWorkbook(s: Startup) {
  try {
    const buffer = generateStartupExcel(s);
    download(
      new Blob([buffer as Uint8Array<ArrayBuffer>], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${s.name.replace(/\s+/g, '_')}_FITT_Tracker.xlsx`,
    );
    toast.success(`Exported ${s.name} Excel workbook`);
  } catch (e) {
    console.error(e);
    toast.error('Failed to export Excel');
  }
}
