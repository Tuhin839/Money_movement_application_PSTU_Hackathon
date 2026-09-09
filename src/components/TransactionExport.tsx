'use client';

import React, { useState, useMemo } from 'react';
import { LedgerItem, fmtBDT, fmtDate, fmtTime } from '@/lib/types';
import { DownloadIcon, HistoryIcon } from './icons';
import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';

interface TransactionExportProps {
  ledger: LedgerItem[];
}

type ExportFormat = 'csv' | 'pdf';
type DateFilter = 'all' | '7d' | '30d' | '90d' | 'custom';

export default function TransactionExport({ ledger }: TransactionExportProps) {
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'DEBIT' | 'CREDIT'>('ALL');

  const filtered = useMemo(() => {
    const now = new Date();
    let from: Date | null = null;

    switch (dateFilter) {
      case '7d': from = new Date(now.getTime() - 7 * 86400000); break;
      case '30d': from = new Date(now.getTime() - 30 * 86400000); break;
      case '90d': from = new Date(now.getTime() - 90 * 86400000); break;
      case 'custom':
        if (customFrom) from = new Date(customFrom);
        break;
      default: from = null;
    }

    const to = dateFilter === 'custom' && customTo ? new Date(customTo + 'T23:59:59') : null;

    return ledger.filter(e => {
      const d = new Date(e.createdAt);
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (typeFilter !== 'ALL' && e.type !== typeFilter) return false;
      return true;
    });
  }, [ledger, dateFilter, customFrom, customTo, typeFilter]);

  const totalCredit = filtered.filter(e => e.type === 'CREDIT').reduce((s, e) => s + Number(e.amount), 0);
  const totalDebit = filtered.filter(e => e.type === 'DEBIT').reduce((s, e) => s + Number(e.amount), 0);

  const exportCSV = () => {
    if (filtered.length === 0) { toast.error('No transactions to export'); return; }

    const headers = ['Date', 'Time', 'Type', 'Description', 'Amount (৳)', 'Balance After (৳)', 'Status'];
    const rows = filtered.map(e => [
      new Date(e.createdAt).toLocaleDateString(),
      new Date(e.createdAt).toLocaleTimeString(),
      e.type,
      `"${e.description.replace(/"/g, '""')}"`,
      e.type === 'CREDIT' ? `+${e.amount}` : `-${e.amount}`,
      e.balanceAfter,
      e.status,
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    downloadFile(csv, 'minionpay-transactions.csv', 'text/csv');
    toast.success(`Exported ${filtered.length} transactions as CSV`);
  };

  const exportPDF = () => {
    if (filtered.length === 0) { toast.error('No transactions to export'); return; }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Title
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('MinionPay — Transaction Report', 14, 20);

    // Date range
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120);
    const dateRange = dateFilter === 'all' ? 'All Time' : dateFilter === 'custom' ? `${customFrom || '...'} to ${customTo || '...'}` : `Last ${dateFilter.replace('d', ' days')}`;
    doc.text(`Generated: ${new Date().toLocaleDateString()} | Period: ${dateRange} | ${filtered.length} transactions`, 14, 28);

    // Summary
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0);
    doc.text(`Total Income: ৳${fmtBDT(totalCredit)}`, 14, 40);
    doc.text(`Total Expenses: ৳${fmtBDT(totalDebit)}`, pageWidth / 2, 40);
    doc.text(`Net: ৳${fmtBDT(totalCredit - totalDebit)}`, pageWidth - 14, 40, { align: 'right' });

    // Divider
    doc.setDrawColor(200);
    doc.line(14, 44, pageWidth - 14, 44);

    // Table header
    let y = 52;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(80);
    const cols = [14, 38, 52, 70, 120, 150, 175];
    const colLabels = ['Date', 'Time', 'Type', 'Description', 'Amount', 'Balance', 'Status'];
    colLabels.forEach((label, i) => doc.text(label, cols[i], y));

    // Rows
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0);
    y += 6;

    for (const e of filtered) {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }

      const dateStr = new Date(e.createdAt).toLocaleDateString();
      const timeStr = new Date(e.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const desc = e.description.length > 35 ? e.description.slice(0, 35) + '…' : e.description;
      const amt = e.type === 'CREDIT' ? `+${e.amount}` : `-${e.amount}`;

      doc.setFontSize(7);
      doc.text(dateStr, cols[0], y);
      doc.text(timeStr, cols[1], y);
      doc.text(e.type, cols[2], y);
      doc.text(desc, cols[3], y);
      doc.text(`৳${amt}`, cols[4], y);
      doc.text(`৳${e.balanceAfter}`, cols[5], y);
      doc.text(e.status, cols[6], y);

      y += 5;
    }

    // Footer
    doc.setFontSize(7);
    doc.setTextColor(150);
    doc.text('MinionPay — Enterprise P2P Ledger', 14, 290);
    doc.text('This is a system-generated report.', pageWidth - 14, 290, { align: 'right' });

    doc.save('minionpay-transactions.pdf');
    toast.success(`Exported ${filtered.length} transactions as PDF`);
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = () => {
    if (format === 'csv') exportCSV();
    else exportPDF();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-black text-[var(--text)] flex items-center gap-2">
          <DownloadIcon size={22} className="text-[var(--gold)]" />
          Export Transactions
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">Download your transaction history</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Filters */}
        <div className="lg:col-span-2 space-y-4">
          {/* Format selector */}
          <div className="glass p-5 card-lift fade-up">
            <h3 className="text-sm font-bold text-[var(--text)] mb-4">Export Format</h3>
            <div className="flex gap-3">
              {(['csv', 'pdf'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`flex-1 p-4 rounded-xl border transition-all text-center ${
                    format === f
                      ? 'border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)]'
                      : 'border-[var(--border)] bg-white/[0.02] text-[var(--text-muted)] hover:border-[var(--gold)]/30'
                  }`}
                >
                  <DownloadIcon size={24} className="mx-auto mb-2" />
                  <p className="text-xs font-bold uppercase">{f}</p>
                  <p className="text-[10px] mt-0.5 opacity-70">{f === 'csv' ? 'Spreadsheet' : 'Document'}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Date filter */}
          <div className="glass p-5 card-lift fade-up fade-up-d1">
            <h3 className="text-sm font-bold text-[var(--text)] mb-4">Date Range</h3>
            <div className="flex flex-wrap gap-2 mb-4">
              {([['all', 'All Time'], ['7d', 'Last 7 Days'], ['30d', 'Last 30 Days'], ['90d', 'Last 90 Days'], ['custom', 'Custom']] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setDateFilter(key)}
                  className={`px-4 py-2 rounded-lg text-[10px] font-semibold transition-all ${
                    dateFilter === key
                      ? 'bg-[var(--gold)] text-[#0A0A0F]'
                      : 'bg-white/[0.04] text-[var(--text-muted)] hover:text-[var(--text-secondary)] border border-[var(--border)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {dateFilter === 'custom' && (
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1 block">From</label>
                  <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} className="input-glass w-full text-sm" />
                </div>
                <div className="flex-1">
                  <label className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1 block">To</label>
                  <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} className="input-glass w-full text-sm" />
                </div>
              </div>
            )}
          </div>

          {/* Type filter */}
          <div className="glass p-5 card-lift fade-up fade-up-d2">
            <h3 className="text-sm font-bold text-[var(--text)] mb-4">Transaction Type</h3>
            <div className="flex gap-2">
              {([['ALL', 'All'], ['CREDIT', 'Income'], ['DEBIT', 'Expenses']] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setTypeFilter(key as any)}
                  className={`px-4 py-2 rounded-lg text-[10px] font-semibold transition-all ${
                    typeFilter === key
                      ? key === 'CREDIT' ? 'bg-[var(--emerald)]/20 text-[var(--emerald)] border border-[var(--emerald)]/30'
                        : key === 'DEBIT' ? 'bg-[var(--rose)]/20 text-[var(--rose)] border border-[var(--rose)]/30'
                        : 'bg-[var(--gold)]/20 text-[var(--gold)] border border-[var(--gold)]/30'
                      : 'bg-white/[0.04] text-[var(--text-muted)] border border-[var(--border)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary + Export button */}
        <div className="space-y-4">
          <div className="glass p-6 card-lift fade-up fade-up-d1 sticky top-6">
            <h3 className="text-sm font-bold text-[var(--text)] mb-4">Export Summary</h3>

            <div className="space-y-3 mb-5">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-muted)]">Transactions</span>
                <span className="font-bold text-[var(--text)]">{filtered.length}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-muted)]">Income</span>
                <span className="font-mono font-bold text-[var(--emerald)]">৳{fmtBDT(totalCredit)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-muted)]">Expenses</span>
                <span className="font-mono font-bold text-[var(--rose)]">৳{fmtBDT(totalDebit)}</span>
              </div>
              <div className="border-t border-[var(--border)] pt-3 flex justify-between">
                <span className="text-xs text-[var(--text-muted)]">Net</span>
                <span className={`font-mono font-bold ${totalCredit - totalDebit >= 0 ? 'text-[var(--emerald)]' : 'text-[var(--rose)]'}`}>
                  ৳{fmtBDT(totalCredit - totalDebit)}
                </span>
              </div>
            </div>

            <button
              onClick={handleExport}
              disabled={filtered.length === 0}
              className="btn-primary w-full !text-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <DownloadIcon size={16} />
              Export as {format.toUpperCase()}
            </button>
          </div>

          {/* Preview */}
          <div className="glass p-5 card-lift fade-up fade-up-d2">
            <h3 className="text-xs font-bold text-[var(--text)] mb-3 flex items-center gap-2">
              <HistoryIcon size={14} className="text-[var(--gold)]" />
              Preview ({Math.min(filtered.length, 5)} of {filtered.length})
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto custom-scroll">
              {filtered.slice(0, 5).map(e => (
                <div key={e.id} className="flex items-center justify-between text-[10px] p-2 rounded-lg bg-white/[0.02]">
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${e.type === 'CREDIT' ? 'bg-[var(--emerald)]' : 'bg-[var(--rose)]'}`} />
                    <span className="text-[var(--text-secondary)] truncate max-w-[120px]">{e.description}</span>
                  </div>
                  <span className={`font-mono font-bold ${e.type === 'CREDIT' ? 'text-[var(--emerald)]' : 'text-[var(--rose)]'}`}>
                    {e.type === 'CREDIT' ? '+' : '-'}৳{fmtBDT(e.amount)}
                  </span>
                </div>
              ))}
              {filtered.length > 5 && (
                <p className="text-[10px] text-[var(--text-muted)] text-center pt-1">
                  +{filtered.length - 5} more transactions
                </p>
              )}
              {filtered.length === 0 && (
                <p className="text-[11px] text-[var(--text-muted)] text-center py-4">
                  No transactions match the current filters
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
