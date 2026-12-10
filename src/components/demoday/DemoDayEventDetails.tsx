'use client';

import { DemoDayEvent, DemoDayInterest, DemoDayPitch } from '@/types';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Calendar, MapPin, Clock, Mic, Target, Handshake, Users, Sparkles, XCircle } from 'lucide-react';

const INTEREST: Record<DemoDayInterest, { label: string; className: string }> = {
  HIGH: { label: 'Strong interest', className: 'bg-[#1D3557] text-white' },
  MEDIUM: { label: 'Interested', className: 'bg-[color-mix(in_oklab,#457B9D_16%,white)] text-[#2E5E7C]' },
  LOW: { label: 'Tracking', className: 'bg-[color-mix(in_oklab,#A8DADC_40%,white)] text-[#255C5F]' },
  PASSED: { label: 'Passed', className: 'bg-[color-mix(in_oklab,#E63946_11%,white)] text-[#B0141F]' },
};

function PitchCard({ pitch }: { pitch: DemoDayPitch }) {
  const strong = pitch.investors.filter((i) => i.interest === 'HIGH').length;
  return (
    <div className="rounded-[var(--card-radius)] border border-[var(--card-border)] bg-md-surface-container-lowest p-4 sm:p-5 space-y-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-base font-medium text-md-on-surface">{pitch.startup}</h4>
            <Badge variant="outline">{pitch.sector}</Badge>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tracking-[0.033em] text-md-on-surface-variant">
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{pitch.time}</span>
            <span className="flex items-center gap-1.5"><Mic className="h-3.5 w-3.5" />{pitch.presenter}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge className="bg-md-primary-container text-md-on-primary-container">
            <Target className="h-3.5 w-3.5" /> Ask: {pitch.ask}
          </Badge>
          {strong > 0 && (
            <Badge className="bg-[color-mix(in_oklab,#A8DADC_40%,white)] text-[#255C5F]">{strong} strong lead{strong > 1 ? 's' : ''}</Badge>
          )}
        </div>
      </div>

      <p className="text-sm leading-5 tracking-[0.018em] text-md-on-surface-variant">{pitch.summary}</p>

      <div>
        <p className="mb-2 text-xs font-medium tracking-[0.042em] text-md-on-surface-variant">
          Pitched to {pitch.investors.length} investors
        </p>
        <ul className="divide-y divide-md-outline-variant rounded-lg border border-md-outline-variant overflow-hidden">
          {pitch.investors.map((inv) => (
            <li key={inv.firm + inv.investor} className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 px-4 py-3 bg-md-surface-container-low/60">
              <div className="sm:w-56 shrink-0">
                <p className="text-sm font-medium text-md-on-surface">{inv.firm}</p>
                <p className="text-xs tracking-[0.033em] text-md-on-surface-variant">{inv.investor}</p>
              </div>
              <Badge className={`${INTEREST[inv.interest].className} shrink-0`}>{INTEREST[inv.interest].label}</Badge>
              <p className="text-sm leading-5 tracking-[0.018em] text-md-on-surface-variant">{inv.note}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-start gap-3 rounded-lg bg-md-secondary-container px-4 py-3 text-md-on-secondary-container">
        <Handshake className="h-5 w-5 shrink-0 mt-0.5" />
        <p className="text-sm leading-5 tracking-[0.018em]">
          <span className="font-medium">Outcome: </span>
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
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-[color-mix(in_oklab,#457B9D_16%,white)] text-[#2E5E7C]">{event.status}</Badge>
                <span className="text-xs tracking-[0.033em] text-md-on-surface-variant">Cohort: {event.cohort}</span>
              </div>
              <DialogTitle>{event.title}</DialogTitle>
              <DialogDescription>{event.description}</DialogDescription>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-sm text-md-on-surface-variant">
                <span className="flex items-center gap-1.5"><Calendar className="h-4 w-4 text-md-primary" />{event.date}</span>
                <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-md-primary" />{event.location}</span>
                <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-md-primary" />{event.attendingInvestors ?? event.investorIds.length} investors attended</span>
              </div>
            </DialogHeader>

            {/* Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Startups pitched', value: allPitches.length, icon: Mic },
                { label: 'Investor meetings', value: meetings, icon: Users },
                { label: 'Strong interest', value: strong, icon: Sparkles },
                { label: 'Passed', value: passed, icon: XCircle },
              ].map((s) => (
                <div key={s.label} className="rounded-[var(--card-radius)] border border-[var(--card-border)] bg-md-surface-container-lowest p-4 shadow-[var(--shadow-card)]">
                  <div className="flex items-center justify-between text-sm font-medium text-md-on-surface-variant">
                    {s.label}
                    <s.icon className="h-5 w-5 text-md-primary" />
                  </div>
                  <p className="text-metric mt-2 text-md-on-surface">{s.value}</p>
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
                    <p className="text-sm tracking-[0.018em] text-md-on-surface-variant">
                      <span className="font-medium text-md-on-surface">Theme:</span> {d.theme} · {d.pitches.length} pitches
                    </p>
                    {d.pitches.map((p) => (
                      <PitchCard key={p.startup} pitch={p} />
                    ))}
                  </TabsContent>
                ))}
              </Tabs>
            ) : (
              <p className="py-8 text-center text-sm text-md-on-surface-variant">
                No pitch sessions recorded for this event yet.
              </p>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
