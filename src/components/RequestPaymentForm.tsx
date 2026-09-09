'use client';

import React from 'react';

interface RequestPaymentFormProps {
  requestTarget: string;
  requestAmount: string;
  requestNote: string;
  requesting: boolean;
  onChange: (field: 'target' | 'amount' | 'note', value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function RequestPaymentForm({ requestTarget, requestAmount, requestNote, requesting, onChange, onSubmit }: RequestPaymentFormProps) {
  return (
    <div className="glass p-6 card-lift">
      <div className="flex items-center gap-3 mb-5">
        <div className="coin-sm" />
        <h3 className="text-sm font-bold text-[var(--text)]">Request Payment</h3>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wider">From</label>
          <input
            type="text"
            required
            placeholder="Phone or User ID"
            value={requestTarget}
            onChange={(e) => onChange('target', e.target.value)}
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
            value={requestAmount}
            onChange={(e) => onChange('amount', e.target.value)}
            className="input-luxury"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wider">Note</label>
          <input
            type="text"
            placeholder="Optional"
            value={requestNote}
            onChange={(e) => onChange('note', e.target.value)}
            className="input-luxury"
          />
        </div>
        <button type="submit" disabled={requesting} className="btn-glass mt-1">
          {requesting ? 'Sending…' : 'Create Request'}
        </button>
      </form>
    </div>
  );
}
