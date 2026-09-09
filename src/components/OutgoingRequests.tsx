'use client';

import React from 'react';
import { MoneyRequestItem, fmtBDT } from '@/lib/types';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'chip !border-amber-500/30 !text-amber-400',
  APPROVED: 'chip-emerald',
  REJECTED: 'chip-rose',
  CANCELLED: 'chip-gold',
};

interface OutgoingRequestsProps {
  requests: MoneyRequestItem[];
}

export default function OutgoingRequests({ requests }: OutgoingRequestsProps) {
  if (requests.length === 0) {
    return (
      <div className="glass p-6 fade-up fade-up-d3">
        <div className="empty-state">
          <RequestGrey />
          <p className="text-sm text-[var(--text-muted)] mt-4">No outgoing requests</p>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">Request money from someone to see it here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass p-6 fade-up fade-up-d3">
      <div className="flex items-center gap-3 mb-5">
        <div className="coin-sm" />
        <div>
          <h3 className="text-sm font-bold text-[var(--text)]">Your Requests</h3>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Money you&apos;ve asked others to send</p>
        </div>
      </div>
      <div className="space-y-2">
        {requests.map((req) => (
          <div key={req.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <div className="min-w-0 flex items-center gap-3">
              <div className="avatar w-8 h-8 text-[10px] bg-white/[0.05] border border-[var(--border)] text-[var(--text-secondary)]">
                {req.payer?.name?.charAt(0).toUpperCase() || '?'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text)] truncate">{req.payer?.name || 'Unknown'}</p>
                <p className="text-[10px] text-[var(--text-muted)] truncate">{req.note || 'No note'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0 justify-between sm:justify-end">
              <span className="text-sm font-bold text-[var(--gold-light)]">৳ {fmtBDT(req.amount)}</span>
              <span className={`chip ${STATUS_STYLES[req.status] || 'chip-gold'}`}>{req.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --- Tiny inline empty-state icon --- */
function RequestGrey() {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)] opacity-40">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M9 15l2 2 4-4" />
    </svg>
  );
}