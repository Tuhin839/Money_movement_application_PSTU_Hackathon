'use client';

import React from 'react';

interface SendMoneyFormProps {
  recipient: string;
  amount: string;
  note: string;
  transferring: boolean;
  onChange: (field: 'recipient' | 'amount' | 'note', value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function SendMoneyForm({ recipient, amount, note, transferring, onChange, onSubmit }: SendMoneyFormProps) {
  return (
    <div className="glass p-6 card-lift">
      <div className="flex items-center gap-3 mb-5">
        <div className="coin-sm" />
        <h3 className="text-sm font-bold text-[var(--text)]">Send Money</h3>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wider">Recipient</label>
          <input
            type="text"
            required
            placeholder="Phone or User ID"
            value={recipient}
            onChange={(e) => onChange('recipient', e.target.value)}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wider">Amount (BDT)</label>
          <input
            type="number"
            step="0.01"
            min="1"
            required
            placeholder="0.00"
            value={amount}
            onChange={(e) => onChange('amount', e.target.value)}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wider">Reference</label>
          <input
            type="text"
            placeholder="Optional note"
            value={note}
            onChange={(e) => onChange('note', e.target.value)}
            className="input-luxury"
          />
        </div>
        <button type="submit" disabled={transferring} className="btn-gold mt-1">
          {transferring ? (
            <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-[#0A0A0F]/30 border-t-[#0A0A0F] rounded-full animate-spin" /> Processing…</span>
          ) : 'Transfer Funds'}
        </button>
      </form>
    </div>
  );
}
