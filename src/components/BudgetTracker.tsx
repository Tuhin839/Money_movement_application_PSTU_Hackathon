'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { LedgerItem, fmtBDT } from '@/lib/types';
import { PlusIcon, XIcon, TargetIcon } from './icons';
import toast from 'react-hot-toast';

interface BudgetTrackerProps {
  ledger: LedgerItem[];
}

interface Budget {
  id: string;
  category: string;
  limit: number;
  color: string;
}

const CATEGORIES = [
  { name: 'Food & Dining', color: '#fb7185' },
  { name: 'Transport', color: '#818cf8' },
  { name: 'Shopping', color: '#facc15' },
  { name: 'Bills & Utilities', color: '#34d399' },
  { name: 'Entertainment', color: '#f472b6' },
  { name: 'Other', color: '#a78bfa' },
];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Food & Dining': ['dinner', 'lunch', 'food', 'restaurant', 'cafe', 'coffee', 'meal', 'eat', 'breakfast', 'snack'],
  'Transport': ['uber', 'taxi', 'bus', 'fuel', 'petrol', 'gas', 'transport', 'travel', 'ride', 'parking'],
  'Shopping': ['shop', 'buy', 'store', 'mall', 'purchase', 'clothes', 'clothing', 'shoes'],
  'Bills & Utilities': ['bill', 'electric', 'water', 'gas', 'internet', 'phone', 'rent', 'utility', 'recharge'],
  'Entertainment': ['movie', 'game', 'fun', 'party', 'concert', 'event', 'subscription', 'netflix', 'spotify'],
};

function categorizeExpense(description: string): string {
  const lower = description.toLowerCase();
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw))) return cat;
  }
  return 'Other';
}

const STORAGE_KEY = 'minionpay-budgets';

function loadBudgets(): Budget[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveBudgets(budgets: Budget[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(budgets));
}

export default function BudgetTracker({ ledger }: BudgetTrackerProps) {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newCat, setNewCat] = useState(CATEGORIES[0].name);
  const [newLimit, setNewLimit] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editLimit, setEditLimit] = useState('');

  useEffect(() => { setBudgets(loadBudgets()); }, []);

  // Current month spending per category
  const spending = useMemo(() => {
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const map: Record<string, number> = {};
    for (const e of ledger) {
      if (e.type !== 'DEBIT') continue;
      const d = new Date(e.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (key !== thisMonth) continue;
      const cat = categorizeExpense(e.description);
      map[cat] = (map[cat] || 0) + Number(e.amount);
    }
    return map;
  }, [ledger]);

  const totalSpent = Object.values(spending).reduce((s, v) => s + v, 0);
  const totalBudget = budgets.reduce((s, b) => s + b.limit, 0);

  const addBudget = () => {
    const limit = parseFloat(newLimit);
    if (!limit || limit <= 0) { toast.error('Enter a valid amount'); return; }
    if (budgets.some(b => b.category === newCat)) { toast.error('Category already has a budget'); return; }
    const cat = CATEGORIES.find(c => c.name === newCat)!;
    const updated = [...budgets, { id: crypto.randomUUID(), category: newCat, limit, color: cat.color }];
    setBudgets(updated);
    saveBudgets(updated);
    setNewLimit('');
    setShowAdd(false);
    toast.success(`Budget set for ${newCat}`);
  };

  const removeBudget = (id: string) => {
    const updated = budgets.filter(b => b.id !== id);
    setBudgets(updated);
    saveBudgets(updated);
    toast.success('Budget removed');
  };

  const updateBudget = (id: string) => {
    const limit = parseFloat(editLimit);
    if (!limit || limit <= 0) { toast.error('Enter a valid amount'); return; }
    const updated = budgets.map(b => b.id === id ? { ...b, limit } : b);
    setBudgets(updated);
    saveBudgets(updated);
    setEditId(null);
    toast.success('Budget updated');
  };

  const monthName = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-[var(--text)] flex items-center gap-2">
            <TargetIcon size={22} className="text-[var(--gold)]" />
            Budget Tracker
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">{monthName} spending limits</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary !text-xs !px-3 !py-1.5 flex items-center gap-1.5">
          <PlusIcon size={14} /> Add Budget
        </button>
      </div>

      {/* Overview card */}
      <div className="glass p-5 card-lift fade-up">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[9px] text-[var(--text-muted)] uppercase tracking-widest">Monthly Overview</span>
          <span className="text-[10px] text-[var(--text-muted)]">
            {totalBudget > 0 ? `${Math.round((totalSpent / totalBudget) * 100)}% used` : 'No budgets set'}
          </span>
        </div>
        {totalBudget > 0 ? (
          <>
            <div className="w-full h-3 rounded-full bg-white/[0.06] overflow-hidden mb-3">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min((totalSpent / totalBudget) * 100, 100)}%`,
                  background: totalSpent > totalBudget
                    ? 'linear-gradient(90deg, #fb7185, #ef4444)'
                    : totalSpent > totalBudget * 0.8
                      ? 'linear-gradient(90deg, #facc15, #fb923c)'
                      : 'linear-gradient(90deg, #34d399, #22d3ee)',
                }}
              />
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--emerald)]">৳{fmtBDT(totalSpent)} spent</span>
              <span className="text-[var(--text-muted)]">৳{fmtBDT(totalBudget)} budget</span>
            </div>
            {totalSpent > totalBudget && (
              <div className="mt-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-400">
                ⚠️ You&apos;ve exceeded your total monthly budget by ৳{fmtBDT(totalSpent - totalBudget)}
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-[var(--text-muted)] text-center py-4">
            Set budgets to track your monthly spending
          </p>
        )}
      </div>

      {/* Add budget form */}
      {showAdd && (
        <div className="glass p-5 card-lift fade-up border border-[var(--gold)]/20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[var(--text)]">Add New Budget</h3>
            <button onClick={() => setShowAdd(false)} className="btn-ghost !p-1.5"><XIcon size={16} /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1.5 block">Category</label>
              <select
                value={newCat}
                onChange={e => setNewCat(e.target.value)}
                className="input-glass w-full text-sm"
              >
                {CATEGORIES.filter(c => !budgets.some(b => b.category === c.name)).map(c => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1.5 block">Monthly Limit (৳)</label>
              <input
                type="number"
                placeholder="0.00"
                value={newLimit}
                onChange={e => setNewLimit(e.target.value)}
                className="input-glass w-full text-sm"
              />
            </div>
            <div className="flex items-end">
              <button onClick={addBudget} className="btn-primary w-full !text-sm">Save Budget</button>
            </div>
          </div>
        </div>
      )}

      {/* Budget cards */}
      {budgets.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.map((b, i) => {
            const spent = spending[b.category] || 0;
            const pct = Math.min((spent / b.limit) * 100, 100);
            const isOver = spent > b.limit;
            const isWarn = pct > 80 && !isOver;
            return (
              <div key={b.id} className={`glass p-5 card-lift fade-up fade-up-d${Math.min(i + 1, 3)} ${isOver ? 'border-rose-500/30' : ''}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full" style={{ background: b.color }} />
                    <span className="text-sm font-bold text-[var(--text)]">{b.category}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => { setEditId(b.id); setEditLimit(String(b.limit)); }} className="btn-ghost !px-2 !py-1 text-[10px]">Edit</button>
                    <button onClick={() => removeBudget(b.id)} className="btn-ghost !px-2 !py-1 text-[10px] !text-rose-400">Remove</button>
                  </div>
                </div>
                {editId === b.id ? (
                  <div className="flex gap-2 mb-3">
                    <input
                      type="number"
                      value={editLimit}
                      onChange={e => setEditLimit(e.target.value)}
                      className="input-glass flex-1 text-sm"
                    />
                    <button onClick={() => updateBudget(b.id)} className="btn-primary !text-xs !px-3">Save</button>
                    <button onClick={() => setEditId(null)} className="btn-ghost !text-xs !px-3">Cancel</button>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between text-xs mb-2">
                      <span className={`${isOver ? 'text-rose-400' : isWarn ? 'text-yellow-400' : 'text-[var(--emerald)]'}`}>
                        ৳{fmtBDT(spent)} spent
                      </span>
                      <span className="text-[var(--text-muted)]">৳{fmtBDT(b.limit)} limit</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          background: isOver
                            ? 'linear-gradient(90deg, #fb7185, #ef4444)'
                            : isWarn
                              ? 'linear-gradient(90deg, #facc15, #fb923c)'
                              : `linear-gradient(90deg, ${b.color}, ${b.color}cc)`,
                        }}
                      />
                    </div>
                    {isOver && (
                      <p className="text-[10px] text-rose-400 mt-2">
                        Over budget by ৳{fmtBDT(spent - b.limit)}
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {budgets.length === 0 && !showAdd && (
        <div className="glass p-12 text-center fade-up">
          <TargetIcon size={48} className="mx-auto text-[var(--text-muted)] opacity-30 mb-4" />
          <p className="text-sm text-[var(--text-muted)] mb-2">No budgets set for this month</p>
          <p className="text-[11px] text-[var(--text-muted)] opacity-60">
            Click &ldquo;Add Budget&rdquo; to set spending limits per category
          </p>
        </div>
      )}
    </div>
  );
}
