'use client';

import React from 'react';
import { UserData } from '@/lib/types';
import {
  HomeIcon, SendIcon, RequestIcon, HistoryIcon, BarChartIcon, UsersIcon, SettingsIcon, LogoutIcon,
  TargetIcon, QRIcon, SplitIcon, DownloadIcon,
} from './icons';
import { initials } from '@/lib/types';

export type NavKey = 'dashboard' | 'send' | 'request' | 'analytics' | 'contacts' | 'history' | 'budget' | 'qr' | 'split' | 'export' | 'settings';

const NAV_ITEMS: { key: NavKey; label: string; icon: (p: any) => JSX.Element }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: HomeIcon },
  { key: 'send', label: 'Send Money', icon: SendIcon },
  { key: 'request', label: 'Request', icon: RequestIcon },
  { key: 'analytics', label: 'Analytics', icon: BarChartIcon },
  { key: 'contacts', label: 'Contacts', icon: UsersIcon },
  { key: 'budget', label: 'Budget', icon: TargetIcon },
  { key: 'qr', label: 'QR Payment', icon: QRIcon },
  { key: 'split', label: 'Bill Split', icon: SplitIcon },
  { key: 'export', label: 'Export', icon: DownloadIcon },
  { key: 'history', label: 'History', icon: HistoryIcon },
  { key: 'settings', label: 'Settings', icon: SettingsIcon },
];

interface SidebarProps {
  active: NavKey;
  onNavigate: (key: NavKey) => void;
  user: UserData;
  pendingCount: number;
  onLogout: () => void;
  hidden: boolean;
}

export default function Sidebar({ active, onNavigate, user, pendingCount, onLogout, hidden }: SidebarProps) {
  return (
    <aside className={`sidebar ${hidden ? 'sidebar-hidden' : ''}`}>
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-[#E8D5A3] via-[#C9A96E] to-[#A07D3F] flex items-center justify-center shadow-lg"
             style={{ boxShadow: '0 0 24px rgba(201, 169, 110, 0.2), inset 0 1px 2px rgba(255,255,255,0.4)' }}>
          <span className="text-[#1a1408] font-black text-xl">৳</span>
        </div>
        <div>
          <h1 className="font-black tracking-tight leading-none text-lg">
            <span className="text-[var(--gold-light)]">Minion</span>
            <span className="text-[var(--text)]">Pay</span>
          </h1>
          <p className="text-[9px] text-[var(--text-muted)] tracking-[0.15em] uppercase mt-0.5">Private Banking</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <p className="sidebar-label">Menu</p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
              {item.key === 'request' && pendingCount > 0 && (
                <span className="nav-badge">{pendingCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="flex items-center gap-3 px-2 mb-3">
          <div className="avatar w-9 h-9 text-xs bg-gradient-to-br from-[#C9A96E] to-[#A07D3F] text-[#1a1408]">
            {initials(user.name)}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--text)] truncate">{user.name}</p>
            <p className="text-[10px] text-[var(--text-muted)] font-mono truncate">{user.phone}</p>
          </div>
        </div>
        <button onClick={onLogout} className="nav-item !text-rose-400/90 hover:!bg-rose-500/10 hover:!text-rose-300">
          <LogoutIcon size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
