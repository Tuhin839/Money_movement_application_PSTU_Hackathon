'use client';

import React from 'react';

interface StatsRowProps {
  ledgerCount: number;
  pendingCount: number;
}

export default function StatsRow({ ledgerCount, pendingCount }: StatsRowProps) {
  return (
    <div className="grid grid-cols-3 gap-4 fade-up fade-up-d3">
      <div className="glass p-4 text-center card-lift">
        <p className="text-[9px] text-[var(--text-muted)] uppercase tracking-widest mb-1">Transactions</p>
        <p className="text-xl font-black text-[var(--gold-light)]">{ledgerCount}</p>
      </div>
      <div className="glass p-4 text-center card-lift">
        <p className="text-[9px] text-[var(--text-muted)] uppercase tracking-widest mb-1">Pending</p>
        <p className="text-xl font-black text-amber-400">{pendingCount}</p>
      </div>
      <div className="glass p-4 text-center card-lift">
        <p className="text-[9px] text-[var(--text-muted)] uppercase tracking-widest mb-1">Status</p>
        <p className="text-[10px] font-bold text-[var(--emerald)] uppercase mt-1.5">Active</p>
      </div>
    </div>
  );
}