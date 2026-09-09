'use client';

import React from 'react';
import { UserData, WalletData, fmtBDT } from '@/lib/types';
import { LockIcon } from './icons';

interface SettingsViewProps {
  user: UserData;
  wallet: WalletData | null;
}

export default function SettingsView({ user, wallet }: SettingsViewProps) {
  return (
    <div className="space-y-6">
      <div className="glass p-6 fade-up fade-up-d1">
        <h3 className="text-sm font-bold text-[var(--text)] mb-5">Profile</h3>
        <div className="flex items-center gap-4 mb-6">
          <div className="avatar w-14 h-14 text-lg bg-gradient-to-br from-[#C9A96E] to-[#A07D3F] text-[#1a1408]">
            {user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
          </div>
          <div>
            <p className="text-base font-bold text-[var(--text)]">{user.name}</p>
            <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">{user.phone}</p>
          </div>
        </div>

        <dl className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-white/[0.04]">
            <dt className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">Email</dt>
            <dd className="text-xs text-[var(--text-secondary)]">{user.email}</dd>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-white/[0.04]">
            <dt className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">Account ID</dt>
            <dd className="text-xs font-mono text-[var(--text-secondary)]">{user.id.slice(0, 16)}</dd>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-white/[0.04]">
            <dt className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">Currency</dt>
            <dd className="text-xs text-[var(--text-secondary)]">{wallet?.currency || 'BDT'}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">Balance</dt>
            <dd className="text-sm font-bold text-[var(--gold-light)]">৳ {fmtBDT(wallet ? wallet.balance : 0)}</dd>
          </div>
        </dl>
      </div>

      <div className="glass p-6 fade-up fade-up-d2">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <LockIcon size={16} className="text-emerald-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[var(--text)]">Security</h3>
            <p className="text-[10px] text-[var(--text-muted)]">Account safeguards</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'ACID Transfers', ok: true },
            { label: 'Double-Entry', ok: true },
            { label: 'Row Locks', ok: true },
          ].map((item) => (
            <div key={item.label} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] text-center">
              <div className="w-4 h-4 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mx-auto mb-2">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
              </div>
              <p className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}