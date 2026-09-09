'use client';

import React, { useState } from 'react';
import { HomeIcon, SendIcon, RequestIcon, BarChartIcon, HistoryIcon, WalletIcon, XIcon, TargetIcon, QRIcon, SplitIcon, DownloadIcon } from './icons';
import { NavKey } from './Sidebar';

const TABS: { key: NavKey; label: string; icon: (p: any) => JSX.Element }[] = [
  { key: 'dashboard', label: 'Home', icon: HomeIcon },
  { key: 'analytics', label: 'Stats', icon: BarChartIcon },
  { key: 'send', label: 'Send', icon: SendIcon },
  { key: 'request', label: 'Requests', icon: RequestIcon },
  { key: 'history', label: 'History', icon: HistoryIcon },
];

const MORE_ITEMS: { key: NavKey; label: string; icon: (p: any) => JSX.Element }[] = [
  { key: 'budget', label: 'Budget', icon: TargetIcon },
  { key: 'qr', label: 'QR Pay', icon: QRIcon },
  { key: 'split', label: 'Split', icon: SplitIcon },
  { key: 'export', label: 'Export', icon: DownloadIcon },
];

interface MobileNavProps {
  active: NavKey;
  onNavigate: (key: NavKey) => void;
  pendingCount: number;
}

export default function MobileNav({ active, onNavigate, pendingCount }: MobileNavProps) {
  const [showMore, setShowMore] = useState(false);
  const isMoreActive = MORE_ITEMS.some(i => i.key === active);

  return (
    <>
      {/* More menu overlay */}
      {showMore && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setShowMore(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="absolute bottom-20 left-4 right-4 glass-strong p-4 rounded-2xl border border-[var(--border)] fade-up"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-[var(--text)]">More Tools</h3>
              <button onClick={() => setShowMore(false)} className="btn-ghost !p-1"><XIcon size={16} /></button>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {MORE_ITEMS.map(item => {
                const Icon = item.icon;
                const isActive = active === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => { onNavigate(item.key); setShowMore(false); }}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all ${
                      isActive ? 'bg-[var(--gold)]/15 text-[var(--gold)]' : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    <Icon size={20} />
                    <span className="text-[9px] font-semibold">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Bottom nav */}
      <nav className="mobile-nav lg:hidden">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => onNavigate(tab.key)}
              className={`mobile-nav-item ${isActive ? 'mobile-nav-item-active' : ''}`}
            >
              <span className="relative">
                <Icon />
                {tab.key === 'request' && pendingCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[var(--gold)] text-[#0A0A0F] text-[9px] font-bold flex items-center justify-center">
                    {pendingCount > 9 ? '9+' : pendingCount}
                  </span>
                )}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => setShowMore(!showMore)}
          className={`mobile-nav-item ${isMoreActive ? 'mobile-nav-item-active' : ''}`}
        >
          <WalletIcon />
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
