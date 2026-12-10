'use client';

import { DemoDayEvent, DemoDayInterest, DemoDayPitch } from '@/types';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TonePill, ToneAvatar, ToneIcon, statusTone, type Tone } from '@/lib/tones';
import { EmptyState } from '@/components/ui/empty-state';
import { Calendar, MapPin, Clock, Mic, Target, Handshake, Users, Sparkles, XCircle } from 'lucide-react';

const INTEREST: Record<DemoDayInterest, { label: string; tone: Tone }> = {
  HIGH: { label: 'Strong interest', tone: 'emerald' },
  MEDIUM: { label: 'Interested', tone: 'ocean' },
  LOW: { label: 'Tracking', tone: 'neutral' },
  PASSED: { label: 'Passed', tone: 'rose' },
};

function PitchCard({ pitch }: { pitch: DemoDayPitch }) {
  const strong = pitch.investors.filter((i) => i.interest === 'HIGH').length;
  return (
    <div className="space-y-4 rounded-[20px] border border-[var(--card-border)] bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <ToneAvatar name={pitch.startup} size="md" square />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-heading text-base font-semibold tracking-[-0.015em] text-[#101828]">{pitch.startup}</h4>
              <span className="rounded-full border border-[#E4E7EC] bg-white px-2.5 py-0.5 text-xs font-medium text-[#344054]">
                {pitch.sector}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#667085]">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden />
                {pitch.time}
              </span>
              <span className="flex items-center gap-1.5">
                <Mic className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden />
                {pitch.presenter}
              </span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <TonePill tone="ocean">
            <Target className="h-3.5 w-3.5" aria-hidden /> Ask: {pitch.ask}
          </TonePill>
          {strong > 0 && (
            <TonePill tone="emerald" dot>
              {strong} strong lead{strong > 1 ? 's' : ''}
            </TonePill>
          )}
        </div>
      </div>

      <p className="text-sm leading-relaxed text-[#475467]">{pitch.summary}</p>

      <div>
        <p className="mb-2 text-xs font-semibold text-[#667085]">Pitched to {pitch.investors.length} investors</p>
        <ul className="divide-y divide-[#F0F2F5] overflow-hidden rounded-2xl border border-[#EAECF0]">
          {pitch.investors.map((inv) => (
            <li key={inv.firm + inv.investor} className="flex flex-col gap-2 bg-[#FCFCFD] px-4 py-3 sm:flex-row sm:items-start sm:gap-4">
              <div className="shrink-0 sm:w-56">
                <p className="text-sm font-medium text-[#101828]">{inv.firm}</p>
                <p className="text-xs text-[#667085]">{inv.investor}</p>
              </div>
              <TonePill tone={INTEREST[inv.interest].tone} dot className="shrink-0 self-start">
                {INTEREST[inv.interest].label}
              </TonePill>
              <p className="text-sm leading-5 text-[#475467]">{inv.note}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-3">
        <ToneIcon tone="emerald" icon={Handshake} size="sm" />
        <p className="text-sm leading-5 text-[#344054]">
          <span className="font-semibold text-[#101828]">Outcome: </span>
          {pitch.outcome}
        </p>
      </div>
    </div>
  );
}

export function DemoDayEventDetails({
  event,
  onClose,
}: {
  event: DemoDayEvent | null;
  onClose: () => void;
}) {
  const agenda = event?.agenda ?? [];
  const allPitches = agenda.flatMap((d) => d.pitches);
  const meetings = allPitches.reduce((n, p) => n + p.investors.length, 0);
  const strong = allPitches.reduce((n, p) => n + p.investors.filter((i) => i.interest === 'HIGH').length, 0);
  const passed = allPitches.reduce((n, p) => n + p.investors.filter((i) => i.interest === 'PASSED').length, 0);

  return (
    <Dialog open={!!event} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
        {event && (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2 pr-10">
                <TonePill tone={statusTone(event.status)} dot className="capitalize">
                  {event.status.toLowerCase()}
                </TonePill>
                <span className="text-xs text-[#667085]">Cohort: {event.cohort}</span>
              </div>
              <DialogTitle className="text-xl">{event.title}</DialogTitle>
              <DialogDescription className="text-[#667085]">{event.description}</DialogDescription>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-sm text-[#475467]">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[var(--tint-amber-fg)]" aria-hidden />
                  {event.date}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[var(--tint-amber-fg)]" aria-hidden />
                  {event.location}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[var(--tint-violet-fg)]" aria-hidden />
                  {event.attendingInvestors ?? event.investorIds.length} investors attended
                </span>
              </div>
            </DialogHeader>

            {/* Summary */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {(
                [
                  { label: 'Startups pitched', value: allPitches.length, icon: Mic, tone: 'ocean' },
                  { label: 'Investor meetings', value: meetings, icon: Users, tone: 'violet' },
                  { label: 'Strong interest', value: strong, icon: Sparkles, tone: 'emerald' },
                  { label: 'Passed', value: passed, icon: XCircle, tone: 'rose' },
                ] as const
              ).map((s) => (
                <div key={s.label} className="rounded-[18px] border border-[var(--card-border)] bg-white p-4 shadow-[var(--shadow-card)]">
                  <div className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#475467]">
                    {s.label}
                    <ToneIcon tone={s.tone} icon={s.icon} size="sm" />
                  </div>
                  <p className="mt-2 font-heading text-[1.75rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[#101828]">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            {agenda.length > 0 ? (
              <Tabs defaultValue={`day-${agenda[0].day}`} className="space-y-4">
                <TabsList className="w-full justify-start">
                  {agenda.map((d) => (
                    <TabsTrigger key={d.day} value={`day-${d.day}`} className="flex-none">
                      Day {d.day} · {d.date}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {agenda.map((d) => (
                  <TabsContent key={d.day} value={`day-${d.day}`} className="space-y-4">
                    <p className="text-sm text-[#475467]">
                      <span className="font-semibold text-[#101828]">Theme:</span> {d.theme} · {d.pitches.length} pitches
                    </p>
                    {d.pitches.map((p) => (
                      <PitchCard key={p.startup} pitch={p} />
                    ))}
                  </TabsContent>
                ))}
              </Tabs>
            ) : (
              <EmptyState
                size="compact"
                tone="amber"
                icon={Mic}
                title="No pitch sessions recorded for this event yet"
                framed
              />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
