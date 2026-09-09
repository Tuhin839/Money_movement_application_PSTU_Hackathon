'use client';

import React, { useState } from 'react';
import Sidebar, { NavKey } from './Sidebar';
import MobileNav from './MobileNav';
import Header from './Header';
import { UserData } from '@/lib/types';

interface LayoutProps {
  user: UserData;
  loading: boolean;
  pendingCount: number;
  onRefresh: () => void;
  onLogout: () => void;
  active: NavKey;
  onNavigate: (key: NavKey) => void;
  children: React.ReactNode;
}

export default function Layout({
  user, loading, pendingCount, onRefresh, onLogout, active, onNavigate, children,
}: LayoutProps) {
  const [sidebarHidden, setSidebarHidden] = useState(true);

  const toggleSidebar = () => setSidebarHidden((h) => !h);
  const handleNavigate = (key: NavKey) => {
    onNavigate(key);
    setSidebarHidden(true);
  };

  return (
    <div className="min-h-screen bg-luxury relative">
      {/* Ambient orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div className="orb" style={{ width: 400, height: 400, top: '-10%', left: '10%', background: 'rgba(201, 169, 110, 0.04)', animationDelay: '0s', animationDuration: '22s' }} />
        <div className="orb" style={{ width: 300, height: 300, bottom: '10%', right: '5%', background: 'rgba(139, 92, 246, 0.04)', animationDelay: '4s', animationDuration: '18s' }} />
        <div className="orb" style={{ width: 250, height: 250, top: '40%', left: '60%', background: 'rgba(52, 211, 153, 0.03)', animationDelay: '8s', animationDuration: '25s' }} />
      </div>

      {/* Desktop sidebar */}
      <Sidebar
        active={active}
        onNavigate={handleNavigate}
        user={user}
        pendingCount={pendingCount}
        onLogout={onLogout}
        hidden={sidebarHidden}
      />

      {/* Main content */}
      <div className="relative z-10 lg:pl-[250px] pb-24 lg:pb-8">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-8">
          <Header
            user={user}
            loading={loading}
            pendingCount={pendingCount}
            onRefresh={onRefresh}
            onLogout={onLogout}
            onToggleSidebar={toggleSidebar}
          />
          {children}
        </div>
      </div>

      {/* Mobile bottom nav */}
      <MobileNav active={active} onNavigate={handleNavigate} pendingCount={pendingCount} />
    </div>
  );
}
