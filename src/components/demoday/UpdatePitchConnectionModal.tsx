'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/store';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ModalHeader, modalStyles } from '@/components/ui/modal-chrome';
import { PitchConnection, PitchConnectionStatus } from '@/types';
import { CheckCircle, Star, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

interface UpdatePitchConnectionModalProps {
  connection: PitchConnection | null;
  isOpen: boolean;
  onClose: () => void;
}

const STATUS_OPTIONS: { value: PitchConnectionStatus; label: string; desc: string }[] = [
  { value: 'INTRODUCED', label: '1. Introduced', desc: 'Deck / teaser sent to partner' },
  { value: 'PITCH_SCHEDULED', label: '2. Pitch Scheduled', desc: 'Call / meeting confirmed' },
  { value: 'PITCHED', label: '3. Pitched', desc: 'Pitch completed, awaiting initial feedback' },
  { value: 'DUE_DILIGENCE', label: '4. Due Diligence', desc: 'Financial, tech & IP DD underway' },
  { value: 'TERM_SHEET', label: '5. Term Sheet Offered', desc: 'Valuation & terms negotiated' },
  { value: 'COMMITTED', label: '6. Committed & Closed', desc: 'Funding agreement executed' },
  { value: 'PASSED', label: 'Passed / Not Interested', desc: 'Fund passed for this stage/thesis' },
];

export function UpdatePitchConnectionModal({
  connection,
  isOpen,
  onClose,
}: UpdatePitchConnectionModalProps) {
  const { updatePitchConnection, startups, investors } = useStore();

  const [status, setStatus] = useState<PitchConnectionStatus>('INTRODUCED');
  const [rating, setRating] = useState<number>(0);
  const [nextAction, setNextAction] = useState('');
  const [notes, setNotes] = useState('');
  const [askAmount, setAskAmount] = useState('');
  const [round, setRound] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (connection) {
      setStatus(connection.status);
      setRating(connection.rating || 0);
      setNextAction(connection.nextAction || '');
      setNotes(connection.notes || '');
      setAskAmount(connection.askAmount || '');
      setRound(connection.round || '');
    }
  }, [connection]);

  if (!isOpen || !connection) return null;

  const startup = startups.find((s) => s.id === connection.startupId);
  const investor = investors.find((i) => i.id === connection.investorId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const updated: PitchConnection = {
        ...connection,
        status,
        rating: rating > 0 ? rating : undefined,
        nextAction: nextAction.trim() || undefined,
        notes: notes.trim(),
        askAmount: askAmount.trim() || connection.askAmount,
        round: round.trim() || connection.round,
        updatedAt: new Date().toISOString().split('T')[0],
      };

      const res = await updatePitchConnection(updated);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`Updated pitch connection for ${startup?.name || 'startup'}!`);
        onClose();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(message || 'Failed to update connection');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={modalStyles.overlay}>
      <div role="dialog" aria-modal="true" aria-labelledby="up-title" className={cn(modalStyles.panel, 'max-w-lg')}>
        <ModalHeader
          icon={TrendingUp}
          tone="ocean"
          title={<span id="up-title">Update Pitch Progress</span>}
          subtitle={`${startup?.name || 'Startup'} ↔ ${investor?.firm || 'Investor'} (${round})`}
          onClose={onClose}
        />

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className={cn(modalStyles.body, 'space-y-4')}>
            {/* Status Select */}
            <div>
              <label htmlFor="up-stage" className={modalStyles.label}>
                Pipeline Stage *
              </label>
              <select
                id="up-stage"
                value={status}
                onChange={(e) => setStatus(e.target.value as PitchConnectionStatus)}
                className={cn(modalStyles.field, 'font-medium')}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} — {opt.desc}
                  </option>
                ))}
              </select>
            </div>

            {/* Investor Interest Rating */}
            <div>
              <p className={modalStyles.label}>Investor Interest Rating</p>
              <div className="flex items-center gap-1 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-2 py-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                    aria-pressed={star <= rating}
                    onClick={() => setRating(star === rating ? 0 : star)}
                    className="rounded-lg p-1 transition-transform hover:scale-110"
                  >
                    <Star className={cn('h-5 w-5', star <= rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#D0D5DD]')} />
                  </button>
                ))}
                <span className="ml-2 text-xs font-medium text-[#667085]">
                  {rating === 0
                    ? 'Unrated'
                    : rating === 5
                    ? 'Very High Interest'
                    : rating === 4
                    ? 'High Interest'
                    : rating === 3
                    ? 'Moderate Interest'
                    : 'Low Interest'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="up-round" className={modalStyles.label}>
                  Target Round
                </label>
                <input
                  id="up-round"
                  value={round}
                  onChange={(e) => setRound(e.target.value)}
                  placeholder="Seed"
                  className={modalStyles.field}
                />
              </div>
              <div>
                <label htmlFor="up-ask" className={modalStyles.label}>
                  Ask Amount
                </label>
                <input
                  id="up-ask"
                  value={askAmount}
                  onChange={(e) => setAskAmount(e.target.value)}
                  placeholder="₹2.5 Cr"
                  className={modalStyles.field}
                />
              </div>
            </div>

            {/* Next Action */}
            <div>
              <label htmlFor="up-next" className={modalStyles.label}>
                Next Action Item
              </label>
              <input
                id="up-next"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="e.g. Schedule tech deep-dive call with CTO next Tuesday"
                className={modalStyles.field}
              />
            </div>

            {/* Notes */}
            <div>
              <label htmlFor="up-notes" className={modalStyles.label}>
                Feedback &amp; Meeting Notes
              </label>
              <textarea
                id="up-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Partner comments, valuation expectations, due diligence questions..."
                className={cn(modalStyles.textarea, 'resize-none')}
              />
            </div>
          </div>

          {/* Footer Buttons */}
          <div className={modalStyles.footer}>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              <CheckCircle />
              {submitting ? 'Updating...' : 'Save Updates'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
