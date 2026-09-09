'use client';

import React from 'react';
import { MoneyRequestItem, fmtBDT } from '@/lib/types';

interface PendingRequestsProps {
  requests: MoneyRequestItem[];
  settlingId: string | null;
  onSettle: (requestId: string, action: 'APPROVE' | 'REJECT') => void;
}

export default function PendingRequests({ requests, settlingId, onSettle }: PendingRequestsProps) {
  if (requests.length === 0) return null;

  return (
    <div className="glass p-5 mb-6 fade-up fade-up-d1">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <h3 className="text-xs font-bold text-[var(--gold-light)] uppercase tracking-wider">
            Pending Requests
          </h3>
        </div>
        <span className="chip chip-gold">{requests.length}</span>
      </div>
      <div className="space-y-3">
        {requests.map((req) => (
          <div key={req.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
            <div className="min-w-0 flex items-center gap-3">
              <div className="avatar w-9 h-9 text-[10px] bg-gradient-to-br from-amber-500/30 to-orange-500/30 border border-amber-500/20 text-amber-300">
                {req.requester?.name?.charAt(0).toUpperCase() || '?'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text)] truncate">{req.requester?.name}</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">{req.note || 'No note'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-lg font-bold text-[var(--gold-light)]">৳ {fmtBDT(req.amount)}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => onSettle(req.id, 'APPROVE')}
                  disabled={settlingId === `${req.id}:APPROVE`}
                  className="btn-ghost !px-3 !py-2 !text-[11px] !border-emerald-500/30 !text-emerald-400 hover:!bg-emerald-500/10 hover:!border-emerald-400/50"
                >
                  {settlingId === `${req.id}:APPROVE` ? '…' : 'Approve'}
                </button>
                <button
                  onClick={() => onSettle(req.id, 'REJECT')}
                  disabled={settlingId === `${req.id}:REJECT`}
                  className="btn-ghost !px-3 !py-2 !text-[11px] !border-rose-500/30 !text-rose-400 hover:!bg-rose-500/10 hover:!border-rose-400/50"
                >
                  {settlingId === `${req.id}:REJECT` ? '…' : 'Decline'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}