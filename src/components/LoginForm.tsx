'use client';

import React from 'react';
import { LockIcon } from './icons';

interface LoginFormProps {
  authPhone: string;
  authName: string;
  authLoading: boolean;
  onPhoneChange: (v: string) => void;
  onNameChange: (v: string) => void;
  onSubmit: (e: React.SyntheticEvent, customName?: string, customPhone?: string) => void;
}

export default function LoginForm({ authPhone, authName, authLoading, onPhoneChange, onNameChange, onSubmit }: LoginFormProps) {
  return (
    <div className="relative z-10 w-full max-w-5xl fade-up">
      {/* Split layout: brand left, form right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* Brand side */}
        <div className="hidden lg:block">
          <div className="flex items-center gap-3 mb-6">
            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-[#E8D5A3] via-[#C9A96E] to-[#A07D3F] flex items-center justify-center shadow-lg"
                 style={{ boxShadow: '0 0 32px rgba(201, 169, 110, 0.25), inset 0 1px 2px rgba(255,255,255,0.4)' }}>
              <span className="text-[#1a1408] font-black text-2xl">৳</span>
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight leading-none">
                <span className="text-[var(--gold-light)]">Minion</span>
                <span className="text-[var(--text)]">Pay</span>
              </h1>
              <p className="text-[10px] text-[var(--text-muted)] tracking-[0.15em] uppercase mt-1">Private Banking · ACID Safe</p>
            </div>
          </div>

          <h2 className="text-4xl font-black text-[var(--text)] leading-tight tracking-tight">
            Money movement,
            <br />
            <span className="text-[var(--gold-light)]">engineered right.</span>
          </h2>
          <p className="mt-4 text-sm text-[var(--text-secondary)] max-w-sm leading-relaxed">
            A hackathon-grade P2P wallet built on row-level locks, double-entry ledgering, and idempotent transfers.
          </p>

          <div className="flex items-center gap-4 mt-8">
            <span className="chip chip-gold">ACID ✓</span>
            <span className="chip chip-gold">Double-Entry</span>
            <span className="chip chip-gold">Row Locks</span>
          </div>
        </div>

        {/* Form side */}
        <div className="glass-strong p-8 lg:p-10">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-[var(--text)]">Welcome Back</h2>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Sign in or auto-register to continue</p>
          </div>

          <form onSubmit={(e) => onSubmit(e)} className="space-y-4">
            <div>
              <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wider">Full Name</label>
              <input
                type="text"
                placeholder="For new accounts"
                value={authName}
                onChange={(e) => onNameChange(e.target.value)}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wider">Phone Number</label>
              <input
                type="text"
                required
                placeholder="01XXXXXXXXX"
                value={authPhone}
                onChange={(e) => onPhoneChange(e.target.value)}
                className="input-luxury"
              />
            </div>
            <button type="submit" disabled={authLoading} className="btn-gold mt-2">
              {authLoading ? (
                <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-[#0A0A0F]/30 border-t-[#0A0A0F] rounded-full animate-spin" /> Authenticating…</span>
              ) : 'Continue'}
            </button>
          </form>

          <div className="my-6 sep" />

          <div>
            <p className="text-[9px] font-semibold text-[var(--text-muted)] uppercase tracking-[0.15em] mb-3">Quick Access</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={(e) => onSubmit(e, 'Alice Tan', '01711111111')}
                className="btn-glass group"
              >
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-violet-500/20 flex items-center justify-center text-xs font-bold text-violet-300 group-hover:border-violet-400/40 transition">A</span>
                <span>Alice</span>
              </button>
              <button
                onClick={(e) => onSubmit(e, 'Bob Rahman', '01822222222')}
                className="btn-glass group"
              >
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/20 flex items-center justify-center text-xs font-bold text-amber-300 group-hover:border-amber-400/40 transition">B</span>
                <span>Bob</span>
              </button>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
            <LockIcon size={12} />
            <span>New phone numbers are auto-registered with a BDT 100,000 welcome grant.</span>
          </div>
        </div>
      </div>
    </div>
  );
}