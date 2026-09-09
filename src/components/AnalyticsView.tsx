'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie,
} from 'recharts';
import { LedgerItem, fmtBDT } from '@/lib/types';

interface AnalyticsViewProps {
  ledger: LedgerItem[];
}

type Period = '7d' | '30d' | 'all';

function groupByDate(entries: LedgerItem[], period: Period) {
  const now = new Date();
  const cutoff = period === '7d'
    ? new Date(now.getTime() - 7 * 86400000)
    : period === '30d'
      ? new Date(now.getTime() - 30 * 86400000)
      : new Date(0);

  const map = new Map<string, { date: string; income: number; expenses: number }>();
  for (const e of entries) {
    const d = new Date(e.createdAt);
    if (d < cutoff) continue;
    const key = d.toISOString().slice(0, 10);
    if (!map.has(key)) map.set(key, { date: key, income: 0, expenses: 0 });
    const bucket = map.get(key)!;
    if (e.type === 'CREDIT') bucket.income += Number(e.amount);
    else bucket.expenses += Number(e.amount);
  }
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date)).map((d) => ({
    ...d,
    dateLabel: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));
}

const COLORS = ['#C9A96E', '#34d399', '#fb7185', '#818cf8', '#facc15'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-strong p-3 !rounded-xl text-xs" style={{ minWidth: 140 }}>
      <p className="font-semibold text-[var(--text)] mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }} className="flex justify-between gap-4">
          <span className="capitalize">{p.dataKey}</span>
          <span className="font-mono font-bold">৳{fmtBDT(p.value)}</span>
        </p>
      ))}
    </div>
  );
};

export default function AnalyticsView({ ledger }: AnalyticsViewProps) {
  const [period, setPeriod] = useState<Period>('30d');

  const chartData = useMemo(() => groupByDate(ledger, period), [ledger, period]);

  const totals = useMemo(() => {
    let income = 0, expenses = 0;
    for (const e of ledger) {
      if (e.type === 'CREDIT') income += Number(e.amount);
      else expenses += Number(e.amount);
    }
    return { income, expenses, net: income - expenses };
  }, [ledger]);

  const typeBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of ledger) {
      if (e.type === 'DEBIT') {
        const label = e.description || e.transactionType.replace(/_/g, ' ');
        map.set(label, (map.get(label) || 0) + Number(e.amount));
      }
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name: name.length > 20 ? name.slice(0, 20) + '…' : name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [ledger]);

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 fade-up">
        <div className="glass p-5 card-lift">
          <p className="text-[9px] text-[var(--text-muted)] uppercase tracking-widest mb-2">Total Income</p>
          <p className="text-2xl font-black text-[var(--emerald)]">৳{fmtBDT(totals.income)}</p>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">{ledger.filter((e) => e.type === 'CREDIT').length} credits</p>
        </div>
        <div className="glass p-5 card-lift">
          <p className="text-[9px] text-[var(--text-muted)] uppercase tracking-widest mb-2">Total Expenses</p>
          <p className="text-2xl font-black text-[var(--rose)]">৳{fmtBDT(totals.expenses)}</p>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">{ledger.filter((e) => e.type === 'DEBIT').length} debits</p>
        </div>
        <div className="glass p-5 card-lift">
          <p className="text-[9px] text-[var(--text-muted)] uppercase tracking-widest mb-2">Net Flow</p>
          <p className={`text-2xl font-black ${totals.net >= 0 ? 'text-[var(--emerald)]' : 'text-[var(--rose)]'}`}>
            {totals.net >= 0 ? '+' : '−'}৳{fmtBDT(Math.abs(totals.net))}
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">{totals.net >= 0 ? 'Surplus' : 'Deficit'}</p>
        </div>
      </div>

      {/* Income vs Expenses bar chart */}
      <div className="glass p-6 fade-up fade-up-d1">
        <div className="flex items-center justify-between mb-5 gap-4 flex-wrap">
          <div>
            <h3 className="text-sm font-bold text-[var(--text)]">Income vs Expenses</h3>
            <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Daily breakdown</p>
          </div>
          <div className="flex gap-1 p-1 rounded-lg bg-white/[0.03] border border-[var(--border)]">
            {([['7d', '7D'], ['30d', '30D'], ['all', 'All']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setPeriod(key)}
                className={`px-3 py-1 rounded-md text-[10px] font-semibold transition-all ${
                  period === key ? 'bg-[var(--gold)] text-[#0A0A0F]' : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {chartData.length === 0 ? (
          <div className="empty-state py-12">
            <p className="text-sm text-[var(--text-muted)]">No data for this period</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="dateLabel" tick={{ fill: '#5a5660', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5a5660', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="income" fill="#34d399" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" fill="#fb7185" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Spending breakdown pie */}
      {typeBreakdown.length > 0 && (
        <div className="glass p-6 fade-up fade-up-d2">
          <h3 className="text-sm font-bold text-[var(--text)] mb-5">Spending Breakdown</h3>
          <div className="flex flex-col md:flex-row items-center gap-8">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={typeBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {typeBreakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="glass-strong p-3 !rounded-xl text-xs">
                        <p className="text-[var(--text)] font-semibold">{payload[0].payload.name}</p>
                        <p className="text-[var(--gold-light)] font-mono font-bold mt-0.5">৳{fmtBDT(payload[0].value as number)}</p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-col gap-2 min-w-[180px]">
              {typeBreakdown.map((item, i) => (
                <div key={item.name} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-[var(--text-secondary)] truncate flex-1">{item.name}</span>
                  <span className="font-mono font-bold text-[var(--text)]">৳{fmtBDT(item.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}