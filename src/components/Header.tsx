'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { UserData } from '@/lib/types';
import { BellIcon, ChevronDownIcon, LogoutIcon, MenuIcon, RefreshIcon } from './icons';
import { initials } from '@/lib/types';

/* ---- Sun / Moon icon pair ---- */
function SunIcon({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="5" />
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
  );
}
function MoonIcon({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
    </svg>
  );
}

interface HeaderProps {
  user: UserData;
  loading: boolean;
  pendingCount: number;
  onRefresh: () => void;
  onLogout: () => void;
  onToggleSidebar: () => void;
}

export default function Header({ user, loading, pendingCount, onRefresh, onLogout, onToggleSidebar }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const menuRef = useRef<HTMLDivElement>(null);

  /* Initialise theme from localStorage */
  useEffect(() => {
    const saved = localStorage.getItem('mp-theme') as 'dark' | 'light' | null;
    const initial = saved || 'dark';
    setTheme(initial);
    document.documentElement.setAttribute('data-theme', initial);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('mp-theme', next);
      return next;
    });
  }, []);

  /* Close profile menu on outside click */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="flex items-center justify-between mb-6 fade-up">
      <div className="flex items-center gap-3">
        <button onClick={onToggleSidebar} className="btn-ghost lg:hidden !px-2.5" aria-label="Toggle menu">
          <MenuIcon />
        </button>
        <div className="header-live hidden md:flex">
          <div className="w-1.5 h-1.5 rounded-full bg-[var(--emerald)] animate-pulse" />
          <span className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Live</span>
        </div>
        <div className="md:hidden">
          <p className="text-xs font-semibold text-[var(--text)]">MinionPay</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="btn-ghost !px-2.5 !py-2"
          aria-label="Toggle theme"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
        </button>

        <button
          onClick={onRefresh}
          className="btn-ghost !px-2.5 !py-2"
          title="Refresh"
          aria-label="Refresh"
        >
          <RefreshIcon className={loading ? 'animate-spin' : ''} />
        </button>

        {/* Notifications badge */}
        <button className="btn-ghost !px-2.5 !py-2 relative" aria-label="Notifications">
          <BellIcon />
          {pendingCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[var(--gold)] text-[#0A0A0F] text-[9px] font-bold flex items-center justify-center">
              {pendingCount > 9 ? '9+' : pendingCount}
            </span>
          )}
        </button>

        {/* Profile dropdown */}
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenuOpen((o) => !o)} className="profile-btn">
            <div className="avatar w-8 h-8 text-[10px] bg-gradient-to-br from-[#C9A96E] to-[#A07D3F] text-[#1a1408]">
              {initials(user.name)}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-[var(--text)] leading-none">{user.name}</p>
              <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{user.phone}</p>
            </div>
            <ChevronDownIcon size={14} className="text-[var(--text-muted)]" />
          </button>

          {menuOpen && (
            <div className="profile-menu">
              <div className="px-3 py-3 border-b border-[var(--border)]">
                <p className="text-sm font-bold text-[var(--text)]">{user.name}</p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">{user.email}</p>
                <p className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5">{user.phone}</p>
              </div>
              <button onClick={toggleTheme} className="nav-item">
                {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
                <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode</span>
              </button>
              <button onClick={() => { setMenuOpen(false); onLogout(); }} className="nav-item !text-rose-400/90 hover:!bg-rose-500/10 hover:!text-rose-300">
                <LogoutIcon size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}