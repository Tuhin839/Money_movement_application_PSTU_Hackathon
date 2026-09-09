'use client';

import React from 'react';
import { HomeIcon, SendIcon, RequestIcon, BarChartIcon, HistoryIcon } from './icons';
import { NavKey } from './Sidebar';

const TABS: { key: NavKey; label: string; icon: (p: any) => JSX.Element }[] = [
  { key: 'dashboard', label: 'Home', icon: HomeIcon },
  { key: 'analytics', label: 'Stats', icon: BarChartIcon },
  { key: 'send', label: 'Send', icon: SendIcon },
  { key: 'request', label: 'Requests', icon: RequestIcon },
  { key: 'history', label: 'History', icon: HistoryIcon },
];

interface MobileNavProps {
  active: NavKey;
  onNavigate: (key: NavKey) => void;
  pendingCount: number;
}

export default function MobileNav({ active, onNavigate, pendingCount }: MobileNavProps) {
  return (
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
    </nav>
  );
}
