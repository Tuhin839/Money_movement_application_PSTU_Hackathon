'use client';

import React, { useState } from 'react';
import { LedgerItem, fmtBDT, fmtTime, fmtDate } from '@/lib/types';

interface TransactionLedgerProps {
  ledger: LedgerItem[];
  loading: boolean;
  onRefresh: () => void;
}

export default function TransactionLedger({ ledger, loading, onRefresh }: TransactionLedgerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL');
  const [search, setSearch] = useState('');

  const filtered = ledger
    .filter((e) => filter === 'ALL' || e.type === filter)
    .filter((e) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        (e.description || '').toLowerCase().includes(q) ||
        (e.transactionType || '').toLowerCase().includes(q) ||
        fmtBDT(e.amount).includes(q) ||
        e.amount.includes(q)
      );
    });

  return (
    <div className="glass p-6 fade-up fade-up-d2">
      <div className="flex items-center justify-between mb-5 gap-4 flex-wrap">
        <div>
          <h3 className="text-sm font-bold text-[var(--text)]">Transaction Ledger</h3>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Double-entry audit trail · immutable</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input
              type="text"
              placeholder="Search transactions…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-luxury !pl-9 !py-2 !text-[11px] !w-[180px] sm:!w-[220px]"
            />
          </div>
          <div className="flex gap-1 p-1 rounded-lg bg-white/[0.03] border border-[var(--border)]">
            {(['ALL', 'CREDIT', 'DEBIT'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-all ${
                  filter === f
                    ? 'bg-[var(--gold)] text-[#0A0A0F]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                {f === 'ALL' ? 'All' : f === 'CREDIT' ? 'In' : 'Out'}
              </button>
            ))}
          </div>
          <button onClick={onRefresh} className="btn-ghost !px-2.5 !py-2" title="Refresh">
            <svg className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto -mx-6 px-6">
        <table className="tbl-lux">
          <thead>
            <tr>
              <th className="px-4">Type</th>
              <th className="px-4">Description</th>
              <th className="px-4 text-right">Amount</th>
              <th className="px-4 text-right hidden sm:table-cell">Balance</th>
              <th className="px-4 text-right">Time</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-16 text-center">
                  <div className="coin-lux mx-auto mb-4 opacity-30" style={{ animation: 'none' }} />
                  <p className="text-sm text-[var(--text-muted)]">{search ? 'No matching transactions' : 'No transactions yet'}</p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1">{search ? 'Try a different search term' : 'Send money or receive a request to get started'}</p>
                </td>
              </tr>
            ) : (
              filtered.map((entry) => {
                const isExpanded = expandedId === entry.id;
                const isCredit = entry.type === 'CREDIT';
                return (
                  <React.Fragment key={entry.id}>
                    <tr
                      onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                      className={`tbl-row ${isExpanded ? 'tbl-row-expanded' : ''}`}
                    >
                      <td className="px-4">
                        <span className={`chip ${isCredit ? 'chip-emerald' : 'chip-rose'}`}>
                          {entry.type}
                        </span>
                      </td>
                      <td className="px-4 text-[var(--text-secondary)] max-w-[180px] truncate">
                        {entry.description || entry.transactionType}
                      </td>
                      <td className={`px-4 text-right font-bold ${isCredit ? 'text-[var(--emerald)]' : 'text-[var(--rose)]'}`}>
                        {isCredit ? '+' : '−'}৳ {fmtBDT(entry.amount)}
                      </td>
                      <td className="px-4 text-right text-[var(--text-muted)] hidden sm:table-cell">
                        ৳ {fmtBDT(entry.balanceAfter)}
                      </td>
                      <td className="px-4 text-right text-[var(--text-muted)] font-mono text-[11px]">
                        {fmtTime(entry.createdAt)}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="tbl-row-detail">
                        <td colSpan={5}>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div>
                              <p className="text-[9px] uppercase tracking-widest text-[var(--text-muted)] mb-1">Transaction ID</p>
                              <p className="font-mono text-[var(--text-secondary)] truncate">{entry.transactionId.slice(0, 16)}…</p>
                            </div>
                            <div>
                              <p className="text-[9px] uppercase tracking-widest text-[var(--text-muted)] mb-1">Type</p>
                              <p className="text-[var(--text-secondary)]">{entry.transactionType}</p>
                            </div>
                            <div>
                              <p className="text-[9px] uppercase tracking-widest text-[var(--text-muted)] mb-1">Date</p>
                              <p className="text-[var(--text-secondary)]">{fmtDate(entry.createdAt)} · {fmtTime(entry.createdAt)}</p>
                            </div>
                            <div>
                              <p className="text-[9px] uppercase tracking-widest text-[var(--text-muted)] mb-1">Status</p>
                              <p className="text-[var(--emerald)] uppercase text-[11px] font-bold">{entry.status}</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}