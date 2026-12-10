'use client';

import { useStore } from '@/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { TonePill, ToneAvatar, type AccentTone } from '@/lib/tones';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Users, Shield, Briefcase, UserCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InviteStaffModal } from '@/components/admin/InviteStaffModal';
import { useState } from 'react';
import type { Role } from '@/types';

/** One tone per role, shared by the KPI cards, role pills and the invite modal. */
const ROLE_TONE: Record<Role, AccentTone> = {
  ADMIN: 'amber',
  INVESTMENT_MANAGER: 'violet',
  INVESTMENT_ASSOCIATE: 'emerald',
};

/** "Portfolio Head 1" -> "PH1", "Portfolio Manager 3" -> "PM3"; other names use ToneAvatar's own initials. */
const roleInitials = (label: string) => {
  const m = label.match(/^Portfolio (Head|Manager) (\S+)$/);
  return m ? `P${m[1][0]}${m[2]}` : undefined;
};

export default function AdminUsersPage() {
  const { users, currentUser } = useStore();
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const isAdmin = currentUser?.role === 'ADMIN';

  const adminCount = users.filter((u) => u.role === 'ADMIN').length;
  const imCount = users.filter((u) => u.role === 'INVESTMENT_MANAGER').length;
  const iaCount = users.filter((u) => u.role === 'INVESTMENT_ASSOCIATE').length;

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <PageHeader
        title="Users & Governance"
        subtitle="Incubator team hierarchy, portfolio head jurisdictions, and portfolio manager venture assignments."
        actions={
          isAdmin && (
            <Button onClick={() => setInviteModalOpen(true)} className="h-10 gap-2 px-4">
              <UserPlus className="h-4 w-4" />
              <span>Invite Team Member</span>
            </Button>
          )
        }
      />

      {/* Role Distribution Metric Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="ocean"
          title="Total Users"
          value={users.length}
          icon={Users}
          trend="~ Active team"
          subtitle="IIT Delhi FITT"
        />
        <StatCard
          tone={ROLE_TONE.ADMIN}
          title="Admins"
          value={adminCount}
          icon={Shield}
          trend="~ Full control"
          subtitle="supervisors"
        />
        <StatCard
          tone={ROLE_TONE.INVESTMENT_MANAGER}
          title="Portfolio Heads"
          value={imCount}
          icon={Briefcase}
          trend="~ Deal leads"
          subtitle="portfolio supervisors"
          emptyHint="No portfolio heads yet"
          emptyAction={isAdmin ? { label: 'Invite one', onClick: () => setInviteModalOpen(true) } : undefined}
        />
        <StatCard
          tone={ROLE_TONE.INVESTMENT_ASSOCIATE}
          title="Portfolio Managers"
          value={iaCount}
          icon={UserCheck}
          trend="~ Operations"
          subtitle="venture managers"
          emptyHint="No portfolio managers yet"
          emptyAction={isAdmin ? { label: 'Invite one', onClick: () => setInviteModalOpen(true) } : undefined}
        />
      </div>

      {/* Users Table */}
      <Card tone="ocean" className="gap-0 pb-2">
        <CardHeader className="pb-4">
          <CardTitle>
            <Users />
            <span className="min-w-0">
              <span className="block">Active Team Directory</span>
              <span className="mt-0.5 block font-sans text-[0.8125rem] font-normal leading-5 tracking-normal text-[#667085]">
                Role based access levels and reporting hierarchy across IIT Delhi FITT.
              </span>
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Direct Portfolio Head</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={4} className="whitespace-normal p-0">
                    <EmptyState size="compact" icon={Users} title="No team members yet" hint="Invited staff will appear here once they join." />
                  </TableCell>
                </TableRow>
              )}
              {users.map((u) => {
                const mgr = u.managerId ? users.find((m) => m.id === u.managerId) : null;
                return (
                  <TableRow key={u.id}>
                    <TableCell className="py-3.5">
                      <div className="flex items-center gap-3">
                        <ToneAvatar name={u.label} initials={roleInitials(u.label)} />
                        <span className="font-semibold text-[#101828]">{u.label}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5 text-[13px] tabular-nums text-[#667085]">{u.email}</TableCell>
                    <TableCell className="py-3.5">
                      <TonePill tone={ROLE_TONE[u.role]} dot>
                        {u.role === 'ADMIN'
                          ? 'Admin'
                          : u.role === 'INVESTMENT_MANAGER'
                          ? 'Portfolio Head'
                          : 'Portfolio Manager'}
                      </TonePill>
                    </TableCell>
                    <TableCell className="py-3.5">
                      {mgr ? (
                        <span className="flex items-center gap-2 font-medium text-[#344054]">
                          <ToneAvatar name={mgr.label} initials={roleInitials(mgr.label)} size="xs" />
                          {mgr.label}
                        </span>
                      ) : (
                        <span className="text-[#98A2B3]">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <InviteStaffModal
        open={inviteModalOpen}
        onOpenChange={setInviteModalOpen}
      />
    </div>
  );
}
