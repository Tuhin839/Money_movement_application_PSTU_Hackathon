'use client';

import React, { useState, useMemo } from 'react';
import { LedgerItem, UserData, fmtBDT, initials } from '@/lib/types';
import { SplitIcon, PlusIcon, XIcon, SendIcon } from './icons';
import toast from 'react-hot-toast';

interface BillSplitterProps {
  ledger: LedgerItem[];
  user: UserData;
  onSendTo?: (target: string) => void;
}

interface SplitEntry {
  contactId: string;
  name: string;
  phone: string;
  amount: number;
}

function extractContacts(ledger: LedgerItem[]) {
  const map = new Map<string, { name: string; phone: string }>();
  for (const e of ledger) {
    const m = e.description.match(/Transfer to (.+?) \((\d{11})\)/i);
    if (m) map.set(m[2], { name: m[1], phone: m[2] });
  }
  // Add current user
  return Array.from(map.entries()).map(([phone, data]) => ({
    id: phone,
    ...data,
  }));
}

export default function BillSplitter({ ledger, user, onSendTo }: BillSplitterProps) {
  const contacts = useMemo(() => extractContacts(ledger), [ledger]);
  const [billTotal, setBillTotal] = useState('');
  const [splitMode, setSplitMode] = useState<'equal' | 'custom'>('equal');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [billNote, setBillNote] = useState('');

  const toggleContact = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const total = parseFloat(billTotal) || 0;
  const includeSelf = true;
  const personCount = selected.size + (includeSelf ? 1 : 0);
  const perPerson = personCount > 0 ? total / personCount : 0;

  const splits: SplitEntry[] = useMemo(() => {
    const result: SplitEntry[] = [];
    // Self
    if (includeSelf) {
      const selfAmount = splitMode === 'equal' ? perPerson : (parseFloat(customAmounts['self']) || 0);
      result.push({ contactId: 'self', name: user.name, phone: user.phone, amount: selfAmount });
    }
    // Others
    for (const id of selected) {
      const c = contacts.find(ct => ct.id === id);
      if (!c) continue;
      const amt = splitMode === 'equal' ? perPerson : (parseFloat(customAmounts[id]) || 0);
      result.push({ contactId: id, name: c.name, phone: c.phone, amount: amt });
    }
    return result;
  }, [selected, perPerson, splitMode, customAmounts, user, contacts, includeSelf]);

  const customTotal = useMemo(() => {
    if (splitMode !== 'custom') return 0;
    return splits.reduce((s, e) => s + e.amount, 0);
  }, [splits, splitMode]);

  const handleSplit = () => {
    if (total <= 0) { toast.error('Enter a bill amount'); return; }
    if (selected.size === 0) { toast.error('Select at least one contact'); return; }
    if (splitMode === 'custom' && Math.abs(customTotal - total) > 0.01) {
      toast.error(`Custom amounts (৳${fmtBDT(customTotal)}) don't match bill (৳${fmtBDT(total)})`);
      return;
    }
    toast.success(`Bill split among ${personCount} people — ৳${fmtBDT(perPerson)} each`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-black text-[var(--text)] flex items-center gap-2">
          <SplitIcon size={22} className="text-[var(--gold)]" />
          Bill Splitter
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">Split expenses evenly or custom amounts</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Inputs */}
        <div className="lg:col-span-2 space-y-4">
          {/* Bill amount */}
          <div className="glass p-5 card-lift fade-up">
            <label className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-2 block">Bill Amount (৳)</label>
            <input
              type="number"
              placeholder="0.00"
              value={billTotal}
              onChange={e => setBillTotal(e.target.value)}
              className="input-glass w-full text-2xl font-bold !py-3"
            />
            <div className="mt-3">
              <label className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1.5 block">Note (optional)</label>
              <input
                type="text"
                placeholder="e.g. Dinner at Restaurant ABC"
                value={billNote}
                onChange={e => setBillNote(e.target.value)}
                className="input-glass w-full text-sm"
              />
            </div>
          </div>

          {/* Split mode */}
          <div className="glass p-5 card-lift fade-up fade-up-d1">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[var(--text)]">Split Method</h3>
              <div className="flex gap-1 p-1 rounded-lg bg-white/[0.03] border border-[var(--border)]">
                {(['equal', 'custom'] as const).map(m => (
                  <button
                    key={m}
                    onClick={() => setSplitMode(m)}
                    className={`px-4 py-1.5 rounded-md text-[10px] font-semibold transition-all capitalize ${
                      splitMode === m ? 'bg-[var(--gold)] text-[#0A0A0F]' : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    {m === 'equal' ? 'Equal Split' : 'Custom Amounts'}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {splitMode === 'equal'
                ? `Bill will be split equally among ${personCount} people — ৳${fmtBDT(perPerson)} each`
                : `Enter custom amounts for each person (total must equal ৳${fmtBDT(total)})`
              }
            </p>
          </div>

          {/* Contact picker */}
          <div className="glass p-5 card-lift fade-up fade-up-d2">
            <h3 className="text-sm font-bold text-[var(--text)] mb-4">Select Contacts</h3>

            {/* Self */}
            <div
              className="flex items-center gap-3 p-3 rounded-xl bg-[var(--gold)]/5 border border-[var(--gold)]/20 mb-3"
            >
              <div className="avatar w-9 h-9 text-xs bg-gradient-to-br from-[#C9A96E] to-[#A07D3F] text-[#1a1408]">
                {initials(user.name)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[var(--text)]">{user.name} <span className="text-[var(--text-muted)]">(you)</span></p>
                <p className="text-[10px] text-[var(--text-muted)] font-mono">{user.phone}</p>
              </div>
              {splitMode === 'custom' && (
                <input
                  type="number"
                  placeholder="৳0"
                  value={customAmounts['self'] || ''}
                  onChange={e => setCustomAmounts(prev => ({ ...prev, self: e.target.value }))}
                  className="input-glass !w-24 text-xs text-right"
                />
              )}
              {splitMode === 'equal' && (
                <span className="text-sm font-bold text-[var(--gold)]">৳{fmtBDT(perPerson)}</span>
              )}
            </div>

            {/* Other contacts */}
            {contacts.length > 0 ? (
              <div className="space-y-2">
                {contacts.map(c => {
                  const isSelected = selected.has(c.id);
                  return (
                    <div
                      key={c.id}
                      onClick={() => toggleContact(c.id)}
                      className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[var(--gold)]/10 border border-[var(--gold)]/30'
                          : 'bg-white/[0.02] border border-[var(--border)] hover:border-[var(--gold)]/20'
                      }`}
                    >
                      <div className={`avatar w-9 h-9 text-xs ${isSelected ? 'bg-gradient-to-br from-[#C9A96E] to-[#A07D3F] text-[#1a1408]' : 'bg-white/[0.06] text-[var(--text-muted)]'}`}>
                        {initials(c.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[var(--text)]">{c.name}</p>
                        <p className="text-[10px] text-[var(--text-muted)] font-mono">{c.phone}</p>
                      </div>
                      {isSelected && splitMode === 'custom' && (
                        <input
                          type="number"
                          placeholder="৳0"
                          value={customAmounts[c.id] || ''}
                          onClick={e => e.stopPropagation()}
                          onChange={e => setCustomAmounts(prev => ({ ...prev, [c.id]: e.target.value }))}
                          className="input-glass !w-24 text-xs text-right"
                        />
                      )}
                      {isSelected && splitMode === 'equal' && (
                        <span className="text-sm font-bold text-[var(--gold)]">৳{fmtBDT(perPerson)}</span>
                      )}
                      {!isSelected && (
                        <span className="text-[10px] text-[var(--text-muted)]">Tap to add</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)] text-center py-4">
                No contacts found — make some transfers first!
              </p>
            )}
          </div>
        </div>

        {/* Right: Summary */}
        <div className="space-y-4">
          {/* Summary card */}
          <div className="glass p-6 card-lift fade-up fade-up-d1 sticky top-6">
            <h3 className="text-sm font-bold text-[var(--text)] mb-4">Split Summary</h3>

            <div className="space-y-3 mb-5">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-muted)]">Bill Total</span>
                <span className="font-mono font-bold text-[var(--text)]">৳{fmtBDT(total)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-muted)]">People</span>
                <span className="font-bold text-[var(--text)]">{personCount}</span>
              </div>
              <div className="border-t border-[var(--border)] pt-3 flex justify-between">
                <span className="text-xs text-[var(--text-muted)]">Per Person</span>
                <span className="text-lg font-black text-[var(--gold)]">৳{fmtBDT(perPerson)}</span>
              </div>
            </div>

            {/* Per-person breakdown */}
            <div className="space-y-2 mb-5">
              {splits.map(s => (
                <div key={s.contactId} className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/[0.02]">
                  <div className="flex items-center gap-2">
                    <div className={`avatar w-6 h-6 text-[8px] ${s.contactId === 'self' ? 'bg-gradient-to-br from-[#C9A96E] to-[#A07D3F] text-[#1a1408]' : 'bg-white/[0.06] text-[var(--text-muted)]'}`}>
                      {initials(s.name)}
                    </div>
                    <span className="text-[var(--text-secondary)]">
                      {s.contactId === 'self' ? `${s.name} (you)` : s.name}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-[var(--text)]">৳{fmtBDT(s.amount)}</span>
                </div>
              ))}
            </div>

            {splitMode === 'custom' && Math.abs(customTotal - total) > 0.01 && total > 0 && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[10px] text-rose-400 mb-4">
                ⚠️ Amounts (৳{fmtBDT(customTotal)}) don&apos;t match bill (৳{fmtBDT(total)})
              </div>
            )}

            <button
              onClick={handleSplit}
              disabled={total <= 0 || selected.size === 0}
              className="btn-primary w-full !text-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Confirm Split
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
