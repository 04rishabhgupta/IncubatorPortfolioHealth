'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Role } from '@/types';
import { cn } from '@/lib/utils';
import { TONES, ToneIcon } from '@/lib/tones';
import { modalStyles } from '@/components/ui/modal-chrome';
import { UserPlus, Loader2, Shield, Briefcase, UserCheck, AlertCircle } from 'lucide-react';

/** Role option tones match the role pills on the Users page: manager emerald, head violet, admin amber. */
const ROLE_ACTIVE = {
  emerald: 'border-transparent bg-[var(--tint-emerald-bg)] text-[var(--tint-emerald-fg)] ring-2 ring-[#10B981]',
  violet: 'border-transparent bg-[var(--tint-violet-bg)] text-[var(--tint-violet-fg)] ring-2 ring-[#8B5CF6]',
  amber: 'border-transparent bg-[var(--tint-amber-bg)] text-[var(--tint-amber-fg)] ring-2 ring-[#F59E0B]',
} as const;

const roleOption = (active: boolean, tone: keyof typeof ROLE_ACTIVE) =>
  cn(
    'flex flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-3 text-xs transition-[background-color,border-color,box-shadow,color]',
    active ? cn(ROLE_ACTIVE[tone], 'font-semibold') : 'border-[#E4E7EC] bg-white text-[#475467] hover:border-[#D0D5DD] hover:bg-[#F9FAFB]'
  );

const fieldLabel = 'text-[13px] font-medium leading-5 text-[#344054]';

interface InviteStaffModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InviteStaffModal({ open, onOpenChange }: InviteStaffModalProps) {
  const { users, inviteStaffUser } = useStore();
  const [email, setEmail] = useState('');
  const [label, setLabel] = useState('');
  const [role, setRole] = useState<Role>('INVESTMENT_ASSOCIATE');
  const [managerId, setManagerId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Portfolio Heads available to supervise Portfolio Managers
  const portfolioHeads = users.filter((u) => u.role === 'INVESTMENT_MANAGER');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid official email address.');
      return;
    }
    if (!label.trim()) {
      setErrorMsg('Please enter the full name of the staff member.');
      return;
    }
    if (role === 'INVESTMENT_ASSOCIATE' && !managerId) {
      setErrorMsg('Portfolio Managers must report to a supervising Portfolio Head.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await inviteStaffUser({
        email: email.trim().toLowerCase(),
        label: label.trim(),
        role,
        managerId: role === 'INVESTMENT_ASSOCIATE' ? managerId : null,
      });

      if (res.error) {
        setErrorMsg(res.error);
        setSubmitting(false);
        return;
      }

      toast.success(`Invitation sent to ${label} (${email})`, {
        description: 'An official Supabase Auth invitation link has been dispatched.',
      });
      onOpenChange(false);
      setEmail('');
      setLabel('');
      setRole('INVESTMENT_ASSOCIATE');
      setManagerId('');
    } catch {
      setErrorMsg('Failed to invite staff member. Please check server logs.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="flex-row items-start gap-3 pr-8">
          <ToneIcon tone="ocean" icon={UserPlus} gradient />
          <div className="min-w-0 space-y-1">
            <DialogTitle>Invite Incubator Staff Member</DialogTitle>
            <DialogDescription className="text-[13px] leading-5 tracking-normal text-[#667085]">
              Invite a new team member to IIT Delhi FITT Folio OS. They will receive an email invitation to set up their account.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {errorMsg && (
            <div className={cn('flex items-start gap-2 rounded-xl p-3 text-xs', TONES.rose.soft, TONES.rose.ring)}>
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="staff-email" className={fieldLabel}>
              Official Email
            </Label>
            <Input
              id="staff-email"
              type="email"
              placeholder="e.g. r.sharma@fitt-iitd.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              className={modalStyles.field}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="staff-name" className={fieldLabel}>
              Full Name &amp; Title
            </Label>
            <Input
              id="staff-name"
              type="text"
              placeholder="e.g. Dr. Rajesh Sharma"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              disabled={submitting}
              className={modalStyles.field}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className={fieldLabel}>
              Governance Role
            </Label>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setRole('INVESTMENT_ASSOCIATE')}
                aria-pressed={role === 'INVESTMENT_ASSOCIATE'}
                className={roleOption(role === 'INVESTMENT_ASSOCIATE', 'emerald')}
              >
                <ToneIcon tone="emerald" icon={UserCheck} size="sm" gradient={role === 'INVESTMENT_ASSOCIATE'} />
                <span className="text-[11px] leading-tight text-center">Portfolio Manager</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('INVESTMENT_MANAGER');
                  setManagerId('');
                }}
                aria-pressed={role === 'INVESTMENT_MANAGER'}
                className={roleOption(role === 'INVESTMENT_MANAGER', 'violet')}
              >
                <ToneIcon tone="violet" icon={Briefcase} size="sm" gradient={role === 'INVESTMENT_MANAGER'} />
                <span className="text-[11px] leading-tight text-center">Portfolio Head</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('ADMIN');
                  setManagerId('');
                }}
                aria-pressed={role === 'ADMIN'}
                className={roleOption(role === 'ADMIN', 'amber')}
              >
                <ToneIcon tone="amber" icon={Shield} size="sm" gradient={role === 'ADMIN'} />
                <span className="text-[11px] leading-tight text-center">Administrator</span>
              </button>
            </div>
          </div>

          {role === 'INVESTMENT_ASSOCIATE' && (
            <div className="space-y-1.5 animate-in fade-in-50 duration-150">
              <Label htmlFor="staff-manager" className={fieldLabel}>
                Supervising Portfolio Head <span className={TONES.rose.text}>*</span>
              </Label>
              <select
                id="staff-manager"
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                disabled={submitting}
                className={modalStyles.field}
                required
              >
                <option value="">Select a supervising Portfolio Head...</option>
                {portfolioHeads.map((ph) => (
                  <option key={ph.id} value={ph.id}>
                    {ph.label} ({ph.email})
                  </option>
                ))}
              </select>
              <p className="text-[11px] leading-4 text-[#667085]">
                Required by FITT governance: Every venture manager must report to a designated Portfolio Head.
              </p>
            </div>
          )}

          <DialogFooter className="-mx-6 -mb-6 mt-2 border-t border-[#F0F2F5] bg-[#FAFBFC] px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="gap-2 px-4"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending Invite…
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Send Invitation
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
