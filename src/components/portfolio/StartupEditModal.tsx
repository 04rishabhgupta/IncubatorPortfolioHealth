'use client';

import { useState, useRef } from 'react';
import { useStore } from '@/store';
import { Startup, Sector, Stage, IPStatus, CommercialSignal } from '@/types';
import { parseStartupExcel } from '@/lib/excelService';
import { computeInvestibilityScore, generateAIAnalysis, detectRedFlags } from '@/lib/aiAnalysis';
import {
  Upload,
  Trash2,
  Save,
  ShieldAlert,
  ChevronDown,
  PencilLine,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ModalHeader, modalStyles } from '@/components/ui/modal-chrome';
import { TonePill } from '@/lib/tones';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface StartupEditModalProps {
  startup: Startup;
  isOpen: boolean;
  onClose: () => void;
  onDeleted?: () => void;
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

export function StartupEditModal({ startup, isOpen, onClose, onDeleted }: StartupEditModalProps) {
  const { updateStartup, deleteStartup, currentUser, users } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(startup.name);
  const [oneLiner, setOneLiner] = useState(startup.oneLiner);
  const [sector, setSector] = useState<Sector>(startup.sector);
  const [stage, setStage] = useState<Stage>(startup.stage);
  const [cohort, setCohort] = useState(startup.cohort);
  const [city, setCity] = useState(startup.city);
  const [website, setWebsite] = useState(startup.website || '');
  const [trl, setTrl] = useState(startup.trl);
  const [ipStatus, setIpStatus] = useState<IPStatus>(startup.ipStatus);
  const [ipOwnershipClear, setIpOwnershipClear] = useState(startup.ipOwnershipClear);
  const [commercialSignal, setCommercialSignal] = useState<CommercialSignal>(startup.commercialSignal);
  const [grantSanctioned, setGrantSanctioned] = useState(startup.grantSanctioned);
  const [grantDisbursed, setGrantDisbursed] = useState(startup.grantDisbursed);
  const [managerId, setManagerId] = useState(startup.managerId);
  const [associateId, setAssociateId] = useState<string | null>(startup.associateId);
  const [tracker, setTracker] = useState(startup.fittTracker);

  const [parsing, setParsing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!isOpen) return null;

  const canDelete =
    currentUser?.role === 'ADMIN' ||
    (currentUser?.role === 'INVESTMENT_MANAGER' && startup.managerId === currentUser.id);

  // Live updated startup draft
  const draftStartup: Startup = {
    ...startup,
    name: name.trim(),
    oneLiner: oneLiner.trim(),
    sector,
    stage,
    cohort,
    city,
    website,
    trl,
    ipStatus,
    ipOwnershipClear,
    commercialSignal,
    grantSanctioned: Number(grantSanctioned),
    grantDisbursed: Number(grantDisbursed),
    managerId,
    associateId,
    fittTracker: tracker,
  };

  const investibility = computeInvestibilityScore(draftStartup);
  const redFlags = detectRedFlags(draftStartup);

  // Handle Excel re-upload
  const handleExcelUpdate = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer;
        const parsed = parseStartupExcel(buffer, startup);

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
        if (parsed.fittTracker) setTracker(parsed.fittTracker);

        toast.success('Excel updated parameters and sheets parsed!');
      } catch (err) {
        console.error(err);
        toast.error('Failed to parse Excel update');
      } finally {
        setParsing(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updatedAI = generateAIAnalysis(draftStartup);
    const finalStartup: Startup = {
      ...draftStartup,
      investibility,
      aiAnalysis: updatedAI,
    };
    const res = await updateStartup(finalStartup);
    if (res?.error) {
      toast.error(`Failed to update startup: ${res.error}`);
      return;
    }
    toast.success(`Updated ${finalStartup.name} profile and recomputed AI diagnostics`);
    onClose();
  };

  const handleDelete = async () => {
    const res = await deleteStartup(startup.id);
    if (res?.error) {
      toast.error(`Failed to remove startup: ${res.error}`);
      return;
    }
    toast.success(`Startup ${startup.name} removed from portfolio`);
    onClose();
    if (onDeleted) onDeleted();
  };

  const managers = users.filter((u) => u.role === 'INVESTMENT_MANAGER');
  const associates = users.filter((u) => u.role === 'INVESTMENT_ASSOCIATE' && u.managerId === managerId);

  return (
    <div className={modalStyles.overlay}>
      <div className={cn(modalStyles.panel, 'max-w-3xl')} role="dialog" aria-modal="true" aria-labelledby="edit-startup-title">
        <ModalHeader
          icon={PencilLine}
          tone="ocean"
          title={<span id="edit-startup-title">Edit Startup: {startup.name}</span>}
          subtitle="Update startup parameters, re-upload Excel metrics, or manage assignments."
          onClose={onClose}
        />

        {/* Excel Re-upload banner */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#F0F2F5] bg-[#FAFBFC] px-6 py-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-[#475467]">Re-sync from Excel:</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleExcelUpdate}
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
              {parsing ? 'Parsing...' : 'Upload Updated Excel'}
            </Button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-[#475467]">Current Investibility:</span>
            <TonePill tone="violet" className="tabular-nums">
              {investibility.total}/100 (Grade {investibility.grade})
            </TonePill>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
          <div className={cn(modalStyles.body, 'space-y-5')}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-startup-name" className={modalStyles.label}>
                  Startup Name
                </label>
                <input id="edit-startup-name" value={name} onChange={(e) => setName(e.target.value)} className={modalStyles.field} required />
              </div>

              <div>
                <label htmlFor="edit-one-liner" className={modalStyles.label}>
                  One-Liner
                </label>
                <input id="edit-one-liner" value={oneLiner} onChange={(e) => setOneLiner(e.target.value)} className={modalStyles.field} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="edit-sector" className={modalStyles.label}>
                  Sector
                </label>
                <SelectField id="edit-sector" value={sector} onChange={(e) => setSector(e.target.value as Sector)}>
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div>
                <label htmlFor="edit-stage" className={modalStyles.label}>
                  Stage
                </label>
                <SelectField id="edit-stage" value={stage} onChange={(e) => setStage(e.target.value as Stage)}>
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div>
                <label htmlFor="edit-cohort" className={modalStyles.label}>
                  Cohort
                </label>
                <input id="edit-cohort" value={cohort} onChange={(e) => setCohort(e.target.value)} className={modalStyles.field} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="edit-trl" className={modalStyles.label}>
                  TRL Level
                </label>
                <input
                  id="edit-trl"
                  type="number"
                  min={1}
                  max={9}
                  value={trl}
                  onChange={(e) => setTrl(Number(e.target.value))}
                  className={cn(modalStyles.field, 'tabular-nums')}
                />
              </div>

              <div>
                <label htmlFor="edit-ip-status" className={modalStyles.label}>
                  IP Status
                </label>
                <SelectField id="edit-ip-status" value={ipStatus} onChange={(e) => setIpStatus(e.target.value as IPStatus)}>
                  <option value="NONE">None</option>
                  <option value="TRADE_SECRET">Trade Secret</option>
                  <option value="FILED">Filed</option>
                  <option value="GRANTED">Granted</option>
                </SelectField>
              </div>

              <div>
                <label htmlFor="edit-ip-clear" className={modalStyles.label}>
                  IP Title Clear?
                </label>
                <SelectField
                  id="edit-ip-clear"
                  value={ipOwnershipClear ? 'YES' : 'NO'}
                  onChange={(e) => setIpOwnershipClear(e.target.value === 'YES')}
                >
                  <option value="YES">Yes</option>
                  <option value="NO">No</option>
                </SelectField>
              </div>

              <div>
                <label htmlFor="edit-commercial-signal" className={modalStyles.label}>
                  Commercial Signal
                </label>
                <SelectField
                  id="edit-commercial-signal"
                  value={commercialSignal}
                  onChange={(e) => setCommercialSignal(e.target.value as CommercialSignal)}
                >
                  <option value="NONE">None</option>
                  <option value="INTEREST">Interest</option>
                  <option value="PILOT_LOI">Pilot / LOI</option>
                  <option value="PAYING">Paying Customers</option>
                </SelectField>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-grant-sanctioned" className={modalStyles.label}>
                  Grant Sanctioned (INR)
                </label>
                <input
                  id="edit-grant-sanctioned"
                  type="number"
                  value={grantSanctioned}
                  onChange={(e) => setGrantSanctioned(Number(e.target.value))}
                  className={cn(modalStyles.field, 'tabular-nums')}
                />
              </div>

              <div>
                <label htmlFor="edit-grant-disbursed" className={modalStyles.label}>
                  Grant Disbursed (INR)
                </label>
                <input
                  id="edit-grant-disbursed"
                  type="number"
                  value={grantDisbursed}
                  onChange={(e) => setGrantDisbursed(Number(e.target.value))}
                  className={cn(modalStyles.field, 'tabular-nums')}
                />
              </div>
            </div>

            {/* Assignments */}
            <div className="grid grid-cols-1 gap-4 rounded-2xl bg-[#F9FAFB] p-4 ring-1 ring-inset ring-[#EEF0F3] sm:grid-cols-2">
              <div>
                <label htmlFor="edit-manager" className={modalStyles.label}>
                  Managing Portfolio Head
                </label>
                <SelectField
                  id="edit-manager"
                  value={managerId}
                  onChange={(e) => {
                    setManagerId(e.target.value);
                    setAssociateId(null);
                  }}
                >
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div>
                <label htmlFor="edit-associate" className={modalStyles.label}>
                  Assigned Portfolio Manager
                </label>
                <SelectField id="edit-associate" value={associateId || ''} onChange={(e) => setAssociateId(e.target.value || null)}>
                  <option value="">Unassigned</option>
                  {associates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>

            {/* Active Red Flags Preview */}
            {redFlags.length > 0 && (
              <div className="space-y-2 rounded-2xl bg-[var(--tint-rose-bg)] p-4 ring-1 ring-inset ring-[var(--tint-rose-ring)]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--tint-rose-fg)]">
                  <ShieldAlert className="h-4 w-4" aria-hidden />
                  Active AI Red Flags ({redFlags.length})
                </div>
                <ul className="space-y-1 text-xs text-[var(--tint-rose-fg)]">
                  {redFlags.map((flag, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#F43F5E]" aria-hidden />
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Delete Section */}
            {canDelete && (
              <div className="border-t border-[#F0F2F5] pt-4">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex items-center gap-1.5 rounded text-xs font-semibold text-[var(--tint-rose-fg)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-rose-ring)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    Remove this startup from incubator portfolio...
                  </button>
                ) : (
                  <div className="flex flex-col gap-3 rounded-2xl bg-[var(--tint-rose-bg)] p-3.5 ring-1 ring-inset ring-[var(--tint-rose-ring)] sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-xs font-medium text-[var(--tint-rose-fg)]">
                      Are you sure? This will remove <b>{startup.name}</b> and its records.
                    </span>
                    <div className="flex shrink-0 gap-2">
                      <Button type="button" variant="outline" size="xs" onClick={() => setConfirmDelete(false)} className="bg-white">
                        Cancel
                      </Button>
                      <Button type="button" variant="rose" size="xs" onClick={handleDelete}>
                        Confirm Delete
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Controls */}
          <div className={modalStyles.footer}>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="gap-1.5 px-6 font-semibold">
              <Save className="h-4 w-4" />
              Save Changes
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
