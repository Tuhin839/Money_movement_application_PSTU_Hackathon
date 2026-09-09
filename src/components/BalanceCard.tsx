'use client';

import React from 'react';
import { WalletData, UserData, fmtBDT } from '@/lib/types';
import { SendIcon, RequestIcon } from './icons';

interface BalanceCardProps {
  wallet: WalletData | null;
  user: UserData;
  onQuickSend: () => void;
  onQuickRequest: () => void;
}

export default function BalanceCard({ wallet, user, onQuickSend, onQuickRequest }: BalanceCardProps) {
  return (
    <div className="glass-gold p-6 md:p-8 mb-6 fade-up fade-up-d1 shimmer-line relative overflow-hidden card-lift">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
        <div>
          <p className="text-[10px] font-semibold text-[var(--gold)] uppercase tracking-[0.15em] mb-2">Total Balance</p>
          <h2 className="text-4xl md:text-5xl font-black text-[var(--text)] tracking-tight leading-none">
            ৳ <span className="text-[var(--gold-light)]">{fmtBDT(wallet ? wallet.balance : 0)}</span>
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] mt-2">
            {wallet?.currency || 'BDT'} · Holder: <span className="text-[var(--text-secondary)]">{user.name}</span>
          </p>
        </div>

        <div className="flex items-center gap-4 md:flex-col md:items-end">
          <div className="flex items-center gap-3">
            <div className="quick-action" onClick={onQuickSend}>
              <SendIcon size={16} />
              <span>Send</span>
            </div>
            <div className="quick-action" onClick={onQuickRequest}>
              <RequestIcon size={16} />
              <span>Request</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
