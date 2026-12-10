'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store';
import { Startup, Sector, Stage, IPStatus, CommercialSignal } from '@/types';
import { parseStartupExcel, generateStartupExcel } from '@/lib/excelService';
import { computeInvestibilityScore, generateAIAnalysis } from '@/lib/aiAnalysis';
import { uploadAuditExcelAction } from '@/app/actions/storage';
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  ChevronDown,
  FileCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ModalHeader, modalStyles } from '@/components/ui/modal-chrome';
import { TonePill } from '@/lib/tones';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface StartupUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultManagerId?: string;
  defaultAssociateId?: string;
}

const SECTORS: Sector[] = [
  'AI_ML',
  'MEDTECH',
  'AGRITECH',
  'CYBERSECURITY',
  'UAV',
  'SEMICONDUCTOR',
  'ADVANCED_MATERIALS',
];

const STAGES: Stage[] = [
  'PRE_INCUBATION',
  'EARLY_INCUBATION',
  'MID_INCUBATION',
  'LATE_INCUBATION',
  'ACCELERATION',
  'GRADUATED',
];

export function StartupUploadModal({
  isOpen,
  onClose,
  defaultManagerId,
  defaultAssociateId,
}: StartupUploadModalProps) {
  const router = useRouter();
  const { createStartup, startups, users } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [oneLiner, setOneLiner] = useState('');
  const [sector, setSector] = useState<Sector>('ADVANCED_MATERIALS');
  const [stage, setStage] = useState<Stage>('LATE_INCUBATION');
  const [cohort, setCohort] = useState('FITT-2026');
  const [city, setCity] = useState('New Delhi');
  const [website, setWebsite] = useState('https://');
  const [trl, setTrl] = useState(7);
  const [ipStatus, setIpStatus] = useState<IPStatus>('FILED');
  const [ipOwnershipClear, setIpOwnershipClear] = useState(true);
  const [commercialSignal, setCommercialSignal] = useState<CommercialSignal>('PAYING');
  const [grantSanctioned, setGrantSanctioned] = useState(5000000);
  const [grantDisbursed, setGrantDisbursed] = useState(3000000);
  const managers = users.filter((u) => u.role === 'INVESTMENT_MANAGER');
  const defaultMgr = defaultManagerId || managers[0]?.id || '';
  const [managerId, setManagerId] = useState(defaultMgr);
  const [associateId, setAssociateId] = useState<string | null>(defaultAssociateId || null);

  // Preserved parsed FITT tracker if uploaded via Excel
  const [parsedTracker, setParsedTracker] = useState<Startup['fittTracker'] | undefined>(undefined);

  if (!isOpen) return null;

  // File Upload & Parsing Handler: Automatically reads and populates all parameters
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    setFileName(file.name);
    setUploadedFile(file);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer;
        const parsed = parseStartupExcel(buffer);

        if (parsed.name) setName(parsed.name);
        if (parsed.oneLiner) setOneLiner(parsed.oneLiner);
        if (parsed.sector) setSector(parsed.sector);
        if (parsed.stage) setStage(parsed.stage);
        if (parsed.cohort) setCohort(parsed.cohort);
        if (parsed.city) setCity(parsed.city);
        if (parsed.website) setWebsite(parsed.website);
        if (parsed.trl !== undefined) setTrl(parsed.trl);
        if (parsed.ipStatus) setIpStatus(parsed.ipStatus);
        if (parsed.ipOwnershipClear !== undefined) setIpOwnershipClear(parsed.ipOwnershipClear);
        if (parsed.commercialSignal) setCommercialSignal(parsed.commercialSignal);
        if (parsed.grantSanctioned !== undefined) setGrantSanctioned(parsed.grantSanctioned);
        if (parsed.grantDisbursed !== undefined) setGrantDisbursed(parsed.grantDisbursed);
        if (parsed.fittTracker) setParsedTracker(parsed.fittTracker);

        toast.success(`Excel file "${file.name}" parsed! All parameters automatically populated.`);
      } catch (err) {
        console.error('Failed to parse Excel:', err);
        toast.error('Failed to parse file. Please verify sheet format.');
      } finally {
        setParsing(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Download Sample Template Handler
  const handleDownloadTemplate = () => {
    try {
      const templateStartup = startups.find((s) => s.id === 's31') || startups[0];
      const buffer = generateStartupExcel(templateStartup);
      const blob = new Blob([buffer as Uint8Array<ArrayBuffer>], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Indigotex_FITT_Tracker_Template.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Downloaded Indigotex multi-sheet template');
    } catch (err) {
      console.error(err);
      toast.error('Error generating template');
    }
  };

  // Form Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Startup name is required');
      return;
    }

    const newId = `s-${Date.now().toString(36)}`;
    const baseStartup: Startup = {
      id: newId,
      name: name.trim(),
      oneLiner: oneLiner.trim() || `${sector} venture at ${stage.toLowerCase()}`,
      sector,
      stage,
      cohort,
      foundedOn: '2024-01-15',
      city,
      website,
      managerId,
      associateId,
      trl,
      trlUpdatedOn: new Date().toISOString().split('T')[0],
      ipStatus,
      ipOwnershipClear,
      commercialSignal,
      grantSanctioned: Number(grantSanctioned) || 0,
      grantDisbursed: Number(grantDisbursed) || 0,
      founderToken: `token-${Date.now()}`,
      archived: false,
      regTags: [],
      fittTracker: parsedTracker,
    };

    // Calculate initial investibility and AI analysis for the startup section
    const finalStartup: Startup = {
      ...baseStartup,
      investibility: computeInvestibilityScore(baseStartup),
      aiAnalysis: generateAIAnalysis(baseStartup),
    };

    const res = await createStartup(finalStartup);
    if (res?.error) {
      toast.error(`Failed to create startup: ${res.error}`);
      return;
    }

    const targetId = res?.data?.id || finalStartup.id;

    if (uploadedFile) {
      try {
        const formData = new FormData();
        formData.append('startupId', targetId);
        formData.append('file', uploadedFile);
        const uploadRes = await uploadAuditExcelAction(formData);
        if (!uploadRes.error) {
          toast.success('Excel audit file securely archived in private storage');
        }
      } catch (uploadErr) {
        console.warn('Failed to archive audit Excel:', uploadErr);
      }
    }

    toast.success(`Startup "${finalStartup.name}" created! Redirecting to startup section...`);
    onClose();
    router.push(`/startups/${targetId}`);
  };

  const associates = users.filter((u) => u.role === 'INVESTMENT_ASSOCIATE' && u.managerId === managerId);

  return (
    <div className={modalStyles.overlay}>
      <div className={cn(modalStyles.panel, 'max-w-3xl')} role="dialog" aria-modal="true" aria-labelledby="add-startup-title">
        <ModalHeader
          icon={FileSpreadsheet}
          tone="ocean"
          title={<span id="add-startup-title">Add Startup</span>}
          subtitle="Upload an Excel sheet (.xlsx/.csv) to auto-fill parameters, or enter details manually."
          onClose={onClose}
        />

        {/* Excel Upload Strip */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#F0F2F5] bg-[#FAFBFC] px-6 py-3.5">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={parsing}
              className="gap-1.5 bg-white font-semibold text-[var(--tint-ocean-fg)]"
            >
              <Upload className="h-3.5 w-3.5" />
              {parsing ? 'Parsing Excel...' : 'Upload Startup Excel (.xlsx)'}
            </Button>

            {fileName && (
              <TonePill tone="ocean" className="max-w-[240px]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="truncate">{fileName}</span>
              </TonePill>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleDownloadTemplate}
            className="gap-1.5 text-xs text-[#475467] hover:text-[var(--tint-ocean-fg)]"
          >
            <Download className="h-3.5 w-3.5" />
            Download Indigotex Template (.xlsx)
          </Button>
        </div>

        {/* Ingested confirmation badge if parsed */}
        {parsedTracker && (
          <div className="mx-6 mt-4 flex shrink-0 items-center gap-2.5 rounded-2xl bg-[var(--tint-ocean-bg)] p-3 text-xs text-[var(--tint-ocean-fg)] ring-1 ring-inset ring-[var(--tint-ocean-ring)]">
            <FileCheck className="h-4 w-4 shrink-0" aria-hidden />
            <span>
              <b>Auto-Extracted from Excel:</b> {name ? `"${name}" · ` : ''}{sector.replace(/_/g, ' ')} ·{' '}
              {parsedTracker.baseline.founders.length} founders ·{' '}
              {parsedTracker.valueChain.length} value chain stages ·{' '}
              ₹{(grantSanctioned / 100000).toFixed(1)}L grants
            </span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className={cn(modalStyles.body, 'space-y-5')}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="startup-name" className={modalStyles.label}>
                  Startup Name *
                </label>
                <input
                  id="startup-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Easiofy Solutions Private Limited"
                  className={modalStyles.field}
                  required
                />
              </div>

              <div>
                <label htmlFor="one-liner" className={modalStyles.label}>
                  One Liner Pitch
                </label>
                <input
                  id="one-liner"
                  value={oneLiner}
                  onChange={(e) => setOneLiner(e.target.value)}
                  placeholder="e.g. AI platform for automated medical imaging & surgical planning"
                  className={modalStyles.field}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label htmlFor="startup-sector" className={modalStyles.label}>
                  Sector
                </label>
                <SelectField id="startup-sector" value={sector} onChange={(e) => setSector(e.target.value as Sector)}>
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div>
                <label htmlFor="startup-stage" className={modalStyles.label}>
                  Incubation Stage
                </label>
                <SelectField id="startup-stage" value={stage} onChange={(e) => setStage(e.target.value as Stage)}>
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div>
                <label htmlFor="cohort" className={modalStyles.label}>
                  Cohort / Batch
                </label>
                <input
                  id="cohort"
                  value={cohort}
                  onChange={(e) => setCohort(e.target.value)}
                  placeholder="e.g. FITT-2026"
                  className={modalStyles.field}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label htmlFor="trl" className={modalStyles.label}>
                  Technology Readiness (TRL 1-9)
                </label>
                <input
                  id="trl"
                  type="number"
                  min={1}
                  max={9}
                  value={trl}
                  onChange={(e) => setTrl(Number(e.target.value) || 1)}
                  className={cn(modalStyles.field, 'tabular-nums')}
                />
              </div>

              <div>
                <label htmlFor="startup-ip-status" className={modalStyles.label}>
                  IP Status
                </label>
                <SelectField id="startup-ip-status" value={ipStatus} onChange={(e) => setIpStatus(e.target.value as IPStatus)}>
                  <option value="GRANTED">GRANTED</option>
                  <option value="FILED">FILED</option>
                  <option value="PROVISIONAL">PROVISIONAL</option>
                  <option value="TRADE_SECRET">TRADE SECRET</option>
                  <option value="NONE">NONE</option>
                </SelectField>
              </div>

              <div>
                <label htmlFor="startup-commercial-signal" className={modalStyles.label}>
                  Commercial Signal
                </label>
                <SelectField
                  id="startup-commercial-signal"
                  value={commercialSignal}
                  onChange={(e) => setCommercialSignal(e.target.value as CommercialSignal)}
                >
                  <option value="PAYING">PAYING CUSTOMERS</option>
                  <option value="PILOT">LOI / ACTIVE PILOT</option>
                  <option value="PRE_REVENUE">PRE-REVENUE</option>
                </SelectField>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="grant-sanctioned" className={modalStyles.label}>
                  Grant Sanctioned (₹)
                </label>
                <input
                  id="grant-sanctioned"
                  type="number"
                  value={grantSanctioned}
                  onChange={(e) => setGrantSanctioned(Number(e.target.value) || 0)}
                  className={cn(modalStyles.field, 'tabular-nums')}
                />
              </div>

              <div>
                <label htmlFor="grant-disbursed" className={modalStyles.label}>
                  Grant Disbursed (₹)
                </label>
                <input
                  id="grant-disbursed"
                  type="number"
                  value={grantDisbursed}
                  onChange={(e) => setGrantDisbursed(Number(e.target.value) || 0)}
                  className={cn(modalStyles.field, 'tabular-nums')}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-2xl bg-[#F9FAFB] p-4 ring-1 ring-inset ring-[#EEF0F3] md:grid-cols-2">
              <div>
                <label htmlFor="startup-manager" className={modalStyles.label}>
                  Assigned Portfolio Head
                </label>
                <SelectField
                  id="startup-manager"
                  value={managerId}
                  onChange={(e) => {
                    setManagerId(e.target.value);
                    setAssociateId(null);
                  }}
                >
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} ({m.email})
                    </option>
                  ))}
                </SelectField>
              </div>

              <div>
                <label htmlFor="startup-associate" className={modalStyles.label}>
                  Assigned Portfolio Manager
                </label>
                <SelectField id="startup-associate" value={associateId || ''} onChange={(e) => setAssociateId(e.target.value || null)}>
                  <option value="">Unassigned</option>
                  {associates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>
          </div>

          {/* Footer Controls */}
          <div className={modalStyles.footer}>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="px-6 font-semibold">
              Create Startup
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Native select in the shared modal field style, with a chevron. */
function SelectField({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={cn(modalStyles.field, 'cursor-pointer appearance-none truncate pr-10', className)}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" aria-hidden />
    </div>
  );
}
