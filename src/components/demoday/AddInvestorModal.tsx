'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { cn } from '@/lib/utils';
import { chipClass } from '@/lib/tones';
import { Button } from '@/components/ui/button';
import { ModalHeader, modalStyles } from '@/components/ui/modal-chrome';
import { Investor, InvestorType } from '@/types';
import { Briefcase, Plus, Globe, Mail, Phone, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

interface AddInvestorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (investor: Investor) => void;
}

const INVESTOR_TYPES: { value: InvestorType; label: string }[] = [
  { value: 'VC_FUND', label: 'Venture Capital Fund (VC)' },
  { value: 'ANGEL_NETWORK', label: 'Angel Network / Syndicate' },
  { value: 'FAMILY_OFFICE', label: 'Family Office' },
  { value: 'CORPORATE_VC', label: 'Corporate VC (CVC)' },
  { value: 'MICRO_VC', label: 'Micro VC' },
];

const AVAILABLE_SECTORS = [
  'DeepTech',
  'AI/ML',
  'Healthcare & MedTech',
  'CleanTech & Energy',
  'AgriTech',
  'SaaS & Enterprise',
  'Defense & Aerospace',
  'FinTech',
  'Semiconductors & Hardware',
  'Advanced Materials',
];

const AVAILABLE_STAGES = ['Pre-Seed', 'Seed', 'Pre-Series A', 'Series A', 'Series B+'];

export function AddInvestorModal({ isOpen, onClose, onSuccess }: AddInvestorModalProps) {
  const { addInvestor } = useStore();

  const [firm, setFirm] = useState('');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('Partner');
  const [type, setType] = useState<InvestorType>('VC_FUND');
  const [ticketSize, setTicketSize] = useState('₹1 Cr - ₹5 Cr');
  const [geography, setGeography] = useState('Pan-India');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [thesis, setThesis] = useState('');
  const [selectedSectors, setSelectedSectors] = useState<string[]>(['DeepTech', 'AI/ML']);
  const [selectedStages, setSelectedStages] = useState<string[]>(['Seed', 'Pre-Series A']);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const toggleSector = (sector: string) => {
    setSelectedSectors((prev) =>
      prev.includes(sector) ? prev.filter((s) => s !== sector) : [...prev, sector]
    );
  };

  const toggleStage = (stage: string) => {
    setSelectedStages((prev) =>
      prev.includes(stage) ? prev.filter((s) => s !== stage) : [...prev, stage]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firm.trim()) {
      toast.error('Firm or fund name is required');
      return;
    }
    if (!name.trim()) {
      toast.error('Partner / contact name is required');
      return;
    }

    setSubmitting(true);
    try {
      const newInvestor: Investor = {
        id: crypto.randomUUID(),
        name: name.trim(),
        firm: firm.trim(),
        title: title.trim() || 'Partner',
        type,
        ticketSize: ticketSize.trim(),
        geography: geography.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        website: website.trim() || undefined,
        linkedin: linkedin.trim() || undefined,
        sectors: selectedSectors,
        stages: selectedStages,
        thesis: thesis.trim(),
        active: true,
        createdAt: new Date().toISOString().split('T')[0],
      };

      const res = await addInvestor(newInvestor);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`Registered "${newInvestor.firm}" into Investor Directory!`);
        if (onSuccess && res.data) onSuccess(res.data);
        onClose();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(message || 'Failed to add investor');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={modalStyles.overlay}>
      <div role="dialog" aria-modal="true" aria-labelledby="ai-title" className={cn(modalStyles.panel, 'max-w-2xl')}>
        <ModalHeader
          icon={Briefcase}
          tone="violet"
          title={<span id="ai-title">Add Investor / VC Fund</span>}
          subtitle="Register venture capital funds, angel networks, and family offices for portfolio demo days"
          onClose={onClose}
        />

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className={cn(modalStyles.body, 'space-y-4')}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ai-firm" className={modalStyles.label}>
                  Firm / Fund Name *
                </label>
                <input
                  id="ai-firm"
                  value={firm}
                  onChange={(e) => setFirm(e.target.value)}
                  placeholder="e.g. Blume Ventures, Kalaari Capital"
                  className={modalStyles.field}
                  required
                />
              </div>
              <div>
                <label htmlFor="ai-name" className={modalStyles.label}>
                  Partner / Contact Name *
                </label>
                <input
                  id="ai-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Vikram Sharma"
                  className={modalStyles.field}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="ai-role" className={modalStyles.label}>
                  Designation / Role
                </label>
                <input
                  id="ai-role"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Managing Partner"
                  className={modalStyles.field}
                />
              </div>
              <div>
                <label htmlFor="ai-type" className={modalStyles.label}>
                  Investor Entity Type
                </label>
                <select
                  id="ai-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as InvestorType)}
                  className={modalStyles.field}
                >
                  {INVESTOR_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ai-ticket" className={modalStyles.label}>
                  Typical Check Size
                </label>
                <input
                  id="ai-ticket"
                  value={ticketSize}
                  onChange={(e) => setTicketSize(e.target.value)}
                  placeholder="₹1 Cr - ₹5 Cr"
                  className={modalStyles.field}
                />
              </div>
            </div>

            <div>
              <label htmlFor="ai-geo" className={modalStyles.label}>
                Geography Focus
              </label>
              <input
                id="ai-geo"
                value={geography}
                onChange={(e) => setGeography(e.target.value)}
                placeholder="e.g. Pan-India, Delhi NCR, South Asia"
                className={modalStyles.field}
              />
            </div>

            {/* Sector Tags */}
            <div>
              <p className={modalStyles.label}>Sector Interests (Click to toggle)</p>
              <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-2.5">
                {AVAILABLE_SECTORS.map((sec) => {
                  const isSelected = selectedSectors.includes(sec);
                  return (
                    <button
                      type="button"
                      key={sec}
                      aria-pressed={isSelected}
                      onClick={() => toggleSector(sec)}
                      className={chipClass(isSelected)}
                    >
                      {isSelected ? `✓ ${sec}` : `+ ${sec}`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stages Tags */}
            <div>
              <p className={modalStyles.label}>Target Investment Stages</p>
              <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-2.5">
                {AVAILABLE_STAGES.map((stg) => {
                  const isSelected = selectedStages.includes(stg);
                  return (
                    <button
                      type="button"
                      key={stg}
                      aria-pressed={isSelected}
                      onClick={() => toggleStage(stg)}
                      className={chipClass(isSelected)}
                    >
                      {isSelected ? `✓ ${stg}` : `+ ${stg}`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Contact Details */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ai-email" className={cn(modalStyles.label, 'flex items-center gap-1.5')}>
                  <Mail className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden /> Email
                </label>
                <input
                  id="ai-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="partner@fund.vc"
                  className={modalStyles.field}
                />
              </div>
              <div>
                <label htmlFor="ai-phone" className={cn(modalStyles.label, 'flex items-center gap-1.5')}>
                  <Phone className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden /> Phone
                </label>
                <input
                  id="ai-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className={modalStyles.field}
                />
              </div>
              <div>
                <label htmlFor="ai-web" className={cn(modalStyles.label, 'flex items-center gap-1.5')}>
                  <Globe className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden /> Website
                </label>
                <input
                  id="ai-web"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://fund.vc"
                  className={modalStyles.field}
                />
              </div>
              <div>
                <label htmlFor="ai-linkedin" className={cn(modalStyles.label, 'flex items-center gap-1.5')}>
                  <ExternalLink className="h-3.5 w-3.5 text-[#98A2B3]" aria-hidden /> LinkedIn Profile
                </label>
                <input
                  id="ai-linkedin"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className={modalStyles.field}
                />
              </div>
            </div>

            {/* Thesis */}
            <div>
              <label htmlFor="ai-thesis" className={modalStyles.label}>
                Investment Thesis / Mandate
              </label>
              <textarea
                id="ai-thesis"
                value={thesis}
                onChange={(e) => setThesis(e.target.value)}
                rows={2}
                placeholder="e.g. Looking for IP-heavy hardware, AI infrastructure, and climate tech with proven lab validation."
                className={cn(modalStyles.textarea, 'resize-none')}
              />
            </div>
          </div>

          {/* Footer Buttons */}
          <div className={modalStyles.footer}>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="violet" disabled={submitting || !firm.trim() || !name.trim()}>
              <Plus />
              {submitting ? 'Adding...' : 'Add to Investor Directory'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
