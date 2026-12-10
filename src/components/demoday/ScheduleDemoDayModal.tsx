'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { scopeStartups } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ModalHeader, modalStyles } from '@/components/ui/modal-chrome';
import { DemoDayEvent } from '@/types';
import { Calendar, Presentation, MapPin, Clock, Building2, Users } from 'lucide-react';
import { toast } from 'sonner';

const pickList = 'max-h-40 space-y-0.5 overflow-y-auto rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-1.5';
const pickRow =
  'flex cursor-pointer select-none items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] transition-colors hover:bg-white has-[:checked]:bg-white has-[:checked]:shadow-[0_1px_2px_rgb(16_24_40/0.06)]';

interface ScheduleDemoDayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ScheduleDemoDayModal({ isOpen, onClose }: ScheduleDemoDayModalProps) {
  const { currentUser, startups: allStartups, investors, createDemoDay } = useStore();

  const accessibleStartups = currentUser ? scopeStartups(currentUser, allStartups) : allStartups;

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 21);
    return d.toISOString().split('T')[0];
  });
  const [time, setTime] = useState('10:00 AM - 1:30 PM IST');
  const [location, setLocation] = useState('Hybrid / IIT Delhi & Zoom');
  const [cohort, setCohort] = useState('Current Incubation Cohort');
  const [description, setDescription] = useState(
    'Showcasing top cohort ventures to institutional venture funds, angel networks, and strategic partners.'
  );
  const [selectedStartupIds, setSelectedStartupIds] = useState<string[]>(() =>
    accessibleStartups.slice(0, 5).map((s) => s.id)
  );
  const [selectedInvestorIds, setSelectedInvestorIds] = useState<string[]>(() =>
    investors.slice(0, 5).map((i) => i.id)
  );
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const toggleStartup = (id: string) => {
    setSelectedStartupIds((prev) =>
      prev.includes(id) ? prev.filter((sId) => sId !== id) : [...prev, id]
    );
  };

  const toggleInvestor = (id: string) => {
    setSelectedInvestorIds((prev) =>
      prev.includes(id) ? prev.filter((iId) => iId !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Event title is required');
      return;
    }
    if (!date) {
      toast.error('Date is required');
      return;
    }

    setSubmitting(true);
    try {
      const newEvent: DemoDayEvent = {
        id: crypto.randomUUID(),
        title: title.trim(),
        date,
        time: time.trim() || undefined,
        location: location.trim(),
        cohort: cohort.trim(),
        description: description.trim(),
        status: 'UPCOMING',
        startupIds: selectedStartupIds,
        investorIds: selectedInvestorIds,
        createdAt: new Date().toISOString().split('T')[0],
      };

      const res = await createDemoDay(newEvent);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`Demo Day "${newEvent.title}" scheduled successfully!`);
        onClose();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(message || 'Failed to schedule Demo Day');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={modalStyles.overlay}>
      <div role="dialog" aria-modal="true" aria-labelledby="sd-title" className={cn(modalStyles.panel, 'max-w-2xl')}>
        <ModalHeader
          icon={Presentation}
          tone="amber"
          title={<span id="sd-title">Schedule Demo Day &amp; Pitch Event</span>}
          subtitle="Organize an investor showcase event with startup pitches and VC speed-networking"
          onClose={onClose}
        />

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className={cn(modalStyles.body, 'space-y-4')}>
            <div>
              <label htmlFor="sd-event-title" className={modalStyles.label}>
                Demo Day Event Title *
              </label>
              <input
                id="sd-event-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. FITT DeepTech & AI Demo Day 2026"
                className={cn(modalStyles.field, 'font-medium')}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sd-date" className={cn(modalStyles.label, 'flex items-center gap-1.5')}>
                  <Calendar className="h-3.5 w-3.5 text-[var(--tint-amber-fg)]" aria-hidden />
                  Event Date *
                </label>
                <input
                  id="sd-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={modalStyles.field}
                  required
                />
              </div>
              <div>
                <label htmlFor="sd-time" className={cn(modalStyles.label, 'flex items-center gap-1.5')}>
                  <Clock className="h-3.5 w-3.5 text-[var(--tint-amber-fg)]" aria-hidden />
                  Event Time
                </label>
                <input
                  id="sd-time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  placeholder="10:00 AM - 1:00 PM IST"
                  className={modalStyles.field}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sd-venue" className={cn(modalStyles.label, 'flex items-center gap-1.5')}>
                  <MapPin className="h-3.5 w-3.5 text-[var(--tint-amber-fg)]" aria-hidden />
                  Venue / Platform
                </label>
                <input
                  id="sd-venue"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="IIT Delhi / Virtual Broadcast"
                  className={modalStyles.field}
                />
              </div>
              <div>
                <label htmlFor="sd-cohort" className={modalStyles.label}>
                  Cohort / Batch
                </label>
                <input
                  id="sd-cohort"
                  value={cohort}
                  onChange={(e) => setCohort(e.target.value)}
                  placeholder="Cohort 8 - Autumn 2026"
                  className={modalStyles.field}
                />
              </div>
            </div>

            <div>
              <label htmlFor="sd-description" className={modalStyles.label}>
                Agenda &amp; Description
              </label>
              <textarea
                id="sd-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className={cn(modalStyles.textarea, 'resize-none')}
              />
            </div>

            {/* Startups selection */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#344054]">
                  <Building2 className="h-3.5 w-3.5 text-[var(--tint-ocean-fg)]" aria-hidden />
                  Pitching Startups ({selectedStartupIds.length} selected)
                </span>
                <span className="text-[11px] text-[#98A2B3]">Click to include in lineup</span>
              </div>
              {accessibleStartups.length === 0 ? (
                <p className="text-xs text-[#667085]">No startups in scope.</p>
              ) : (
                <div className={pickList}>
                  {accessibleStartups.map((s) => {
                    const checked = selectedStartupIds.includes(s.id);
                    return (
                      <label key={s.id} className={pickRow}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStartup(s.id)}
                          className="h-4 w-4 shrink-0 rounded accent-[#D97706]"
                        />
                        <span className="font-medium text-[#101828]">{s.name}</span>
                        <span className="truncate text-xs text-[#667085]">
                          • {s.sector.replace('_', ' ')} • {s.stage.replace('_', ' ')}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Investors selection */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#344054]">
                  <Users className="h-3.5 w-3.5 text-[var(--tint-violet-fg)]" aria-hidden />
                  Invited Investors / VCs ({selectedInvestorIds.length} selected)
                </span>
                <span className="text-[11px] text-[#98A2B3]">Click to invite</span>
              </div>
              {investors.length === 0 ? (
                <p className="rounded-xl border border-[var(--tint-amber-ring)] bg-[var(--tint-amber-bg)] p-3 text-xs text-[var(--tint-amber-fg)]">
                  No investors in directory yet. You can invite investors later after scheduling.
                </p>
              ) : (
                <div className={pickList}>
                  {investors.map((inv) => {
                    const checked = selectedInvestorIds.includes(inv.id);
                    return (
                      <label key={inv.id} className={pickRow}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleInvestor(inv.id)}
                          className="h-4 w-4 shrink-0 rounded accent-[#D97706]"
                        />
                        <span className="font-medium text-[#101828]">{inv.firm}</span>
                        <span className="truncate text-xs text-[#667085]">
                          ({inv.name} • {inv.ticketSize})
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className={modalStyles.footer}>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="amber" disabled={submitting || !title.trim()}>
              <Presentation />
              {submitting ? 'Scheduling...' : 'Schedule Event'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
