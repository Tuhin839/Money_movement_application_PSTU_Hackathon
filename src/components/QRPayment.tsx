'use client';

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { UserData, fmtBDT } from '@/lib/types';
import { QRIcon, SendIcon, CopyIcon } from './icons';
import toast from 'react-hot-toast';

interface QRPaymentProps {
  user: UserData;
  balance: string;
}

export default function QRPayment({ user, balance }: QRPaymentProps) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [mode, setMode] = useState<'receive' | 'send'>('receive');

  const qrData = JSON.stringify({
    type: 'minionpay',
    action: mode,
    phone: user.phone,
    name: user.name,
    amount: amount ? parseFloat(amount).toFixed(2) : undefined,
    note: note || undefined,
    ts: Date.now(),
  });

  const paymentUrl = `https://minionpay.app/pay?phone=${user.phone}${amount ? `&amount=${parseFloat(amount).toFixed(2)}` : ''}${note ? `&note=${encodeURIComponent(note)}` : ''}`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success('Copied to clipboard');
    }).catch(() => {
      toast.error('Failed to copy');
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-black text-[var(--text)] flex items-center gap-2">
          <QRIcon size={22} className="text-[var(--gold)]" />
          QR Payment
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">Generate or scan QR codes for quick payments</p>
      </div>

      {/* Mode toggle */}
      <div className="flex gap-1 p-1 rounded-xl bg-white/[0.03] border border-[var(--border)] w-fit">
        {(['receive', 'send'] as const).map(m => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-5 py-2 rounded-lg text-xs font-semibold transition-all capitalize ${
              mode === m ? 'bg-[var(--gold)] text-[#0A0A0F]' : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            }`}
          >
            {m === 'receive' ? 'Receive Money' : 'Request Payment'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* QR Generator */}
        <div className="glass p-6 card-lift fade-up">
          <h3 className="text-sm font-bold text-[var(--text)] mb-4">
            {mode === 'receive' ? 'Your Payment QR' : 'Payment Request QR'}
          </h3>

          {/* Inputs */}
          <div className="space-y-3 mb-6">
            <div>
              <label className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1.5 block">
                {mode === 'receive' ? 'Amount (optional — leave blank for any amount)' : 'Amount to Request'}
              </label>
              <input
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="input-glass w-full text-sm"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1.5 block">Note (optional)</label>
              <input
                type="text"
                placeholder="e.g. Dinner split, Ride fare..."
                value={note}
                onChange={e => setNote(e.target.value)}
                className="input-glass w-full text-sm"
                maxLength={50}
              />
            </div>
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center gap-4">
            <div className="bg-white p-5 rounded-2xl shadow-lg">
              <QRCodeSVG
                value={qrData}
                size={200}
                bgColor="#ffffff"
                fgColor="#1a1408"
                level="H"
                includeMargin={false}
              />
            </div>

            {/* User info below QR */}
            <div className="text-center">
              <p className="text-sm font-bold text-[var(--text)]">{user.name}</p>
              <p className="text-[11px] text-[var(--text-muted)] font-mono">{user.phone}</p>
              {amount && (
                <p className="text-lg font-black text-[var(--gold)] mt-1">৳{fmtBDT(amount)}</p>
              )}
              {note && (
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5 italic">&ldquo;{note}&rdquo;</p>
              )}
            </div>
          </div>
        </div>

        {/* Info panel */}
        <div className="space-y-4">
          {/* How it works */}
          <div className="glass p-6 card-lift fade-up fade-up-d1">
            <h3 className="text-sm font-bold text-[var(--text)] mb-4">How it works</h3>
            <div className="space-y-3">
              {[
                { step: '1', text: mode === 'receive' ? 'Show this QR code to the sender' : 'Share this QR with the payer', color: '#34d399' },
                { step: '2', text: 'They scan it with their camera or payment app', color: '#818cf8' },
                { step: '3', text: 'Payment details are pre-filled — they just confirm', color: '#facc15' },
              ].map(s => (
                <div key={s.step} className="flex items-start gap-3">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5"
                    style={{ background: `${s.color}20`, color: s.color }}
                  >
                    {s.step}
                  </span>
                  <p className="text-xs text-[var(--text-secondary)]">{s.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Copy payment link */}
          <div className="glass p-5 card-lift fade-up fade-up-d2">
            <h3 className="text-sm font-bold text-[var(--text)] mb-3">Payment Link</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={paymentUrl}
                readOnly
                className="input-glass flex-1 text-[11px] font-mono !opacity-70"
              />
              <button
                onClick={() => copyToClipboard(paymentUrl)}
                className="btn-primary !px-4 !text-xs flex items-center gap-1.5"
              >
                <CopyIcon size={14} /> Copy
              </button>
            </div>
          </div>

          {/* Balance reminder */}
          <div className="glass p-5 card-lift fade-up fade-up-d3">
            <p className="text-[9px] text-[var(--text-muted)] uppercase tracking-widest mb-1">Your Balance</p>
            <p className="text-xl font-black text-[var(--gold)]">৳{fmtBDT(balance)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
