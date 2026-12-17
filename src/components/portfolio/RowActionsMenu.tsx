'use client';

import { useRouter } from 'next/navigation';
import { Download, ExternalLink, MoreHorizontal, PanelRightOpen, Pencil, Pin, PinOff, Send } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import type { Startup } from '@/types';
import { cn } from '@/lib/utils';

export interface StartupActions {
  onQuickView: (s: Startup) => void;
  onEdit?: (s: Startup) => void;
  onExport: (s: Startup) => void;
  onPitch?: (s: Startup) => void;
  onTogglePin: (s: Startup) => void;
  isPinned: (id: string) => boolean;
  canEdit: (s: Startup) => boolean;
  canPitch: (s: Startup) => boolean;
}

/** "⋯" menu with every per-startup action, so rows and cards stay compact. */
export function RowActionsMenu({ startup, actions, className }: { startup: Startup; actions: StartupActions; className?: string }) {
  const router = useRouter();
  const pinned = actions.isPinned(startup.id);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Actions for ${startup.name}`}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink-200 bg-surface text-ink-600 outline-none transition-colors hover:border-ink-300 hover:text-ink-900 focus-visible:ring-4 focus-visible:ring-[var(--tint-ocean-ring)] data-popup-open:border-ink-300 data-popup-open:text-ink-900',
          className,
        )}
      >
        <MoreHorizontal className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={() => actions.onQuickView(startup)}>
          <PanelRightOpen /> Quick view
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push(`/startups/${startup.id}`)}>
          <ExternalLink /> Open full page
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => actions.onTogglePin(startup)}>
          {pinned ? <PinOff /> : <Pin />} {pinned ? 'Unpin' : 'Pin to top'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {actions.onEdit && actions.canEdit(startup) && (
          <DropdownMenuItem onClick={() => actions.onEdit?.(startup)}>
            <Pencil /> Edit details
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => actions.onExport(startup)}>
          <Download /> Export workbook
        </DropdownMenuItem>
        {actions.onPitch && actions.canPitch(startup) && (
          <DropdownMenuItem onClick={() => actions.onPitch?.(startup)}>
            <Send /> Pitch to VC
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
