'use client';

import React, { useMemo } from 'react';
import { LedgerItem, fmtBDT, fmtTime, initials } from '@/lib/types';
import { SendIcon } from './icons';

interface RecentContactsProps {
  ledger: LedgerItem[];
  onSendTo: (phoneOrName: string) => void;
}

interface Contact {
  name: string;
  phone: string;
  lastAmount: number;
  lastDate: string;
  type: 'sent' | 'received';
  initials: string;
}

const GRADIENTS = [
  'from-violet-500/30 to-blue-500/30 border-violet-500/20 text-violet-300',
  'from-amber-500/30 to-orange-500/30 border-amber-500/20 text-amber-300',
  'from-emerald-500/30 to-teal-500/30 border-emerald-500/20 text-emerald-300',
  'from-rose-500/30 to-pink-500/30 border-rose-500/20 text-rose-300',
  'from-cyan-500/30 to-blue-500/30 border-cyan-500/20 text-cyan-300',
];

function extractContact(desc: string): { name: string; phone: string } | null {
  // "Transfer to Alice Tan (01711111111)"
  const transferMatch = desc.match(/Transfer to (.+?) \((\d{11})\)/i);
  if (transferMatch) return { name: transferMatch[1], phone: transferMatch[2] };

  // "Settlement for Request #abcdef01: note"
  const settleMatch = desc.match(/Settlement for Request #[a-f0-9]+:\s*(.*)/i);
  if (settleMatch) return { name: settleMatch[1] || 'Request', phone: '' };

  return null;
}

export default function RecentContacts({ ledger, onSendTo }: RecentContactsProps) {
  const contacts = useMemo(() => {
    const map = new Map<string, Contact>();

    for (const entry of ledger) {
      const info = extractContact(entry.description);
      if (!info) continue;

      const key = info.phone || info.name;
      const existing = map.get(key);
      const entryDate = new Date(entry.createdAt).getTime();
      const existingDate = existing ? new Date(existing.lastDate).getTime() : 0;

      if (!existing || entryDate > existingDate) {
        map.set(key, {
          name: info.name,
          phone: info.phone,
          lastAmount: Number(entry.amount),
          lastDate: entry.createdAt,
          type: entry.type === 'CREDIT' ? 'received' : 'sent',
          initials: initials(info.name),
        });
      }
    }

    return Array.from(map.values())
      .sort((a, b) => new Date(b.lastDate).getTime() - new Date(a.lastDate).getTime())
      .slice(0, 6);
  }, [ledger]);

  if (contacts.length === 0) {
    return (
      <div className="glass p-6 fade-up fade-up-d2">
        <div className="empty-state py-8">
          <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-[var(--border)] flex items-center justify-center mb-4">
            <SendIcon size={24} className="text-[var(--text-muted)] opacity-40" />
          </div>
          <p className="text-sm text-[var(--text-muted)]">No contacts yet</p>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">Send money to someone to see them here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass p-6 fade-up fade-up-d2">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-sm font-bold text-[var(--text)]">Recent Contacts</h3>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">People you&apos;ve transacted with</p>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {contacts.map((c, i) => (
          <button
            key={c.phone || c.name}
            onClick={() => onSendTo(c.phone || c.name)}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.06] hover:border-white/[0.1] transition-all group text-center"
          >
            <div className={`avatar w-11 h-11 text-xs bg-gradient-to-br ${GRADIENTS[i % GRADIENTS.length]} border group-hover:scale-110 transition-transform`}>
              {c.initials}
            </div>
            <div className="min-w-0 w-full">
              <p className="text-xs font-semibold text-[var(--text)] truncate">{c.name}</p>
              <p className={`text-[10px] font-bold mt-0.5 ${c.type === 'sent' ? 'text-[var(--rose)]' : 'text-[var(--emerald)]'}`}>
                {c.type === 'sent' ? '↑' : '↓'} ৳{fmtBDT(c.lastAmount)}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}