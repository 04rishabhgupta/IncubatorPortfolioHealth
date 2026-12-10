import * as React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ToneIcon, type Tone } from '@/lib/tones';

export interface EmptyStateProps {
  title: string;
  hint?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: Tone;
  /** Buttons / links. */
  action?: React.ReactNode;
  /** `compact` for inside tables and small cards. */
  size?: 'default' | 'compact';
  /** Draw the dashed frame (use when the empty state stands alone, not inside a card). */
  framed?: boolean;
  className?: string;
}

/** The one empty state: tinted icon, title, hint, optional action. */
export function EmptyState({ title, hint, icon = Inbox, tone = 'ocean', action, size = 'default', framed = false, className }: EmptyStateProps) {
  const compact = size === 'compact';
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'gap-2 px-4 py-8' : 'gap-3 px-6 py-12',
        framed && 'rounded-[var(--card-radius)] border border-dashed border-[#D0D5DD] bg-white/70',
        className,
      )}
    >
      <ToneIcon tone={tone} icon={icon} size={compact ? 'md' : 'lg'} />
      <div className="max-w-md">
        <p className={cn('font-heading font-semibold tracking-[-0.015em] text-[#101828]', compact ? 'text-sm' : 'text-base')}>{title}</p>
        {hint && <p className={cn('mt-1 text-[#667085]', compact ? 'text-xs' : 'text-sm')}>{hint}</p>}
      </div>
      {action && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}
