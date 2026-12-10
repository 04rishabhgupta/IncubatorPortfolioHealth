import crypto from 'crypto';
import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  startupFromRow,
  metricFromRow,
  assessmentFromRow,
  milestoneFromRow,
  mentorMatchFromRow,
  dataRequestFromRow,
  founderActionItemFromRow,
} from '@/lib/supabase/mappers';
import { FounderPortalClient } from './FounderPortalClient';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { ToneIcon, TonePill } from '@/lib/tones';

interface PageProps {
  params: Promise<{ token: string }>;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

export default async function FounderPortalPage({ params }: PageProps) {
  const { token } = await params;

  if (!token) {
    notFound();
  }

  const tokenHash = hashToken(token);
  const admin = createAdminClient();

  // 1. Look up active founder_links row (must not be revoked, must not be expired)
  const { data: link, error: linkError } = await admin
    .from('founder_links')
    .select('id, startup_id, expires_at, revoked_at')
    .eq('token_hash', tokenHash)
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  if (linkError || !link) {
    return (
      <div className="folio-canvas flex min-h-screen flex-col items-center justify-center p-6 text-center antialiased">
        <div className="relative w-full max-w-md space-y-6 overflow-hidden rounded-[24px] border border-[var(--card-border)] bg-white p-8 shadow-[0_24px_60px_-28px_rgb(16_24_40/0.35)]">
          {/* Thin risk edge along the top */}
          <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[image:var(--grad-rose)]" />
          <ToneIcon tone="rose" icon={ShieldAlert} gradient size="lg" className="mx-auto h-14 w-14 [&>svg]:h-7 [&>svg]:w-7" />

          <div className="space-y-2.5">
            <TonePill tone="rose" dot className="text-[11px]">
              Access Restricted
            </TonePill>
            <h1 className="font-heading text-2xl font-semibold tracking-[-0.03em] text-[#101828]">Invalid or Expired Link</h1>
            <p className="text-sm leading-relaxed text-[#667085]">
              This founder portal magic link is invalid, has expired, or was revoked by incubator
              administration.
            </p>
          </div>

          <div className="space-y-1.5 rounded-2xl bg-[#F9FAFB] p-4 text-left text-xs leading-5 text-[#475467] ring-1 ring-inset ring-[#EEF0F3]">
            <p className="font-semibold text-[#101828]">What should I do?</p>
            <p>
              Please contact your assigned Portfolio Manager or Portfolio Head at FITT to request a fresh,
              active founder portal link.
            </p>
          </div>

          <Link
            href="/login"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[image:var(--grad-brand)] px-4 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgb(29_53_87/0.8)] transition-shadow hover:shadow-[0_14px_26px_-12px_rgb(29_53_87/0.85)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-md-secondary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> Return to Staff Login
          </Link>
        </div>
      </div>
    );
  }

  // 2. Load ONLY that startup's data with the admin client
  const startupId = link.startup_id;

  const [
    startupRes,
    metricsRes,
    assessmentsRes,
    milestonesRes,
    matchesRes,
    requestsRes,
    actionItemsRes,
  ] = await Promise.all([
    admin.from('startups').select('*').eq('id', startupId).maybeSingle(),
    admin
      .from('monthly_metrics')
      .select('*')
      .eq('startup_id', startupId)
      .order('month', { ascending: true }),
    admin
      .from('health_assessments')
      .select('*')
      .eq('startup_id', startupId)
      .order('created_at', { ascending: false }),
    admin
      .from('milestones')
      .select('*')
      .eq('startup_id', startupId)
      .order('target_date', { ascending: true }),
    admin
      .from('mentor_matches')
      .select('*')
      .eq('startup_id', startupId)
      .eq('status', 'ACTIVE'),
    admin
      .from('data_requests')
      .select('*')
      .eq('startup_id', startupId)
      .order('due_date', { ascending: true }),
    admin
      .from('founder_action_items')
      .select('*')
      .eq('startup_id', startupId)
      .order('created_at', { ascending: false }),
  ]);

  if (!startupRes.data || startupRes.data.archived) {
    notFound();
  }

  const startup = startupFromRow(startupRes.data);
  const metrics = (metricsRes.data || []).map((row) => metricFromRow(row));
  const assessments = (assessmentsRes.data || []).map((row) => assessmentFromRow(row));
  const milestones = (milestonesRes.data || []).map((row) => milestoneFromRow(row));
  const mentorMatches = (matchesRes.data || []).map((row) => mentorMatchFromRow(row));
  const dataRequests = (requestsRes.data || []).map((row) => dataRequestFromRow(row));
  const actionItems = (actionItemsRes.data || []).map((row) => founderActionItemFromRow(row));

  return (
    <FounderPortalClient
      startup={startup}
      metrics={metrics}
      assessments={assessments}
      initialMilestones={milestones}
      initialMentorMatches={mentorMatches}
      initialDataRequests={dataRequests}
      initialActionItems={actionItems}
      token={token}
    />
  );
}
