'use client';

import React, { useCallback, useMemo, useState } from 'react';
import toast, { Toaster } from 'react-hot-toast';

import Layout from '@/components/Layout';
import type { NavKey } from '@/components/Sidebar';
import LoginForm from '@/components/LoginForm';
import BalanceCard from '@/components/BalanceCard';
import SendMoneyForm from '@/components/SendMoneyForm';
import RequestPaymentForm from '@/components/RequestPaymentForm';
import TransactionLedger from '@/components/TransactionLedger';
import PendingRequests from '@/components/PendingRequests';
import OutgoingRequests from '@/components/OutgoingRequests';
import StatsRow from '@/components/StatsRow';
import SettingsView from '@/components/SettingsView';
import AnalyticsView from '@/components/AnalyticsView';
import RecentContacts from '@/components/RecentContacts';
import BudgetTracker from '@/components/BudgetTracker';
import QRPayment from '@/components/QRPayment';
import BillSplitter from '@/components/BillSplitter';
import TransactionExport from '@/components/TransactionExport';

import {
  UserData, WalletData, LedgerItem, MoneyRequestItem,
  isValidBDPhone, fmtBDT,
} from '@/lib/types';

export default function WalletDashboard() {
  /* ---------- Auth state ---------- */
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);
  const [authPhone, setAuthPhone] = useState('');
  const [authName, setAuthName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  /* ---------- Wallet data ---------- */
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [ledger, setLedger] = useState<LedgerItem[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<MoneyRequestItem[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<MoneyRequestItem[]>([]);
  const [loading, setLoading] = useState(false);

  /* ---------- Send form ---------- */
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [transferring, setTransferring] = useState(false);

  /* ---------- Request form ---------- */
  const [requestTarget, setRequestTarget] = useState('');
  const [requestAmount, setRequestAmount] = useState('');
  const [requestNote, setRequestNote] = useState('');
  const [requesting, setRequesting] = useState(false);

  const [settlingId, setSettlingId] = useState<string | null>(null);

  /* ---------- Navigation ---------- */
  const [activeNav, setActiveNav] = useState<NavKey>('dashboard');

  const refreshData = useCallback(async (userId: string) => {
    if (!userId) return;
    try {
      setLoading(true);
      const [walletRes, reqRes] = await Promise.all([
        fetch(`/api/wallet?userId=${userId}`),
        fetch(`/api/requests?userId=${userId}`),
      ]);
      if (walletRes.ok) {
        const wData = await walletRes.json();
        setWallet(wData.wallet);
        setLedger(wData.ledgerHistory);
        setCurrentUser(wData.user);
      }
      if (reqRes.ok) {
        const rData = await reqRes.json();
        setIncomingRequests(rData.incoming);
        setOutgoingRequests(rData.outgoing);
      }
    } catch {
      toast.error('Failed to sync wallet data');
    } finally {
      setLoading(false);
    }
  }, []);

  /* ---------- Handlers ---------- */
  const handlePhoneAuth = async (e?: React.SyntheticEvent, customName?: string, customPhone?: string) => {
    if (e) e.preventDefault();
    const phoneToSubmit = customPhone ?? authPhone;
    const nameToSubmit = customName ?? authName;
    if (!phoneToSubmit) { toast.error('Please enter a phone number.'); return; }
    if (!isValidBDPhone(phoneToSubmit)) {
      toast.error('Invalid Bangladeshi phone number — use 01XXXXXXXXX or +8801XXXXXXXXX');
      return;
    }
    setAuthLoading(true);
    const toastId = toast.loading('Authenticating...');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneToSubmit, name: nameToSubmit }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(data.message, { id: toastId, duration: data.isNewUser ? 5000 : 3500 });
      setCurrentUser(data.user);
      setActiveNav('dashboard');
      refreshData(data.user.id);
      setAuthPhone(''); setAuthName('');
    } catch (err: any) {
      toast.error(err.message, { id: toastId });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!recipient || !amount || Number(amount) <= 0) {
      toast.error('Enter a valid recipient and amount.'); return;
    }
    const isPhoneNumber = /^\+?\d+$/.test(recipient.trim());
    if (isPhoneNumber && !isValidBDPhone(recipient)) {
      toast.error('Invalid Bangladeshi phone number.'); return;
    }
    setTransferring(true);
    const idempotencyKey = crypto.randomUUID();
    const toastId = toast.loading('Processing ACID transfer...');
    try {
      const res = await fetch('/api/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-idempotency-key': idempotencyKey },
        body: JSON.stringify({
          senderUserId: currentUser.id,
          recipientPhoneOrId: recipient,
          amount: parseFloat(amount).toFixed(2),
          description: note,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      toast.success(`BDT ${fmtBDT(amount)} sent to ${result.data.recipientName}`, { id: toastId, duration: 4000 });
      setRecipient(''); setAmount(''); setNote('');
      refreshData(currentUser.id);
    } catch (err: any) {
      toast.error(err.message, { id: toastId, duration: 5000 });
    } finally {
      setTransferring(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const isPhoneNumber = /^\+?\d+$/.test(requestTarget.trim());
    if (isPhoneNumber && !isValidBDPhone(requestTarget)) {
      toast.error('Invalid Bangladeshi phone number.'); return;
    }
    setRequesting(true);
    const toastId = toast.loading('Sending request...');
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requesterId: currentUser.id,
          payerPhoneOrId: requestTarget,
          amount: parseFloat(requestAmount).toFixed(2),
          note: requestNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success('Request sent', { id: toastId });
      setRequestTarget(''); setRequestAmount(''); setRequestNote('');
      refreshData(currentUser.id);
    } catch (err: any) {
      toast.error(err.message, { id: toastId });
    } finally {
      setRequesting(false);
    }
  };

  const handleSettleRequest = async (requestId: string, action: 'APPROVE' | 'REJECT') => {
    if (!currentUser) return;
    setSettlingId(`${requestId}:${action}`);
    const toastId = toast.loading(action === 'APPROVE' ? 'Approving & transferring...' : 'Declining...');
    try {
      const res = await fetch(`/api/requests/${requestId}/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payerUserId: currentUser.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`Request ${action.toLowerCase()}d`, { id: toastId });
      refreshData(currentUser.id);
    } catch (err: any) {
      toast.error(err.message, { id: toastId });
    } finally {
      setSettlingId(null);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null); setWallet(null); setLedger([]);
    setIncomingRequests([]); setOutgoingRequests([]);
    toast('Signed out');
  };

  const pendingCount = useMemo(() => incomingRequests.length, [incomingRequests]);

  /* ---------- Toast config (shared) ---------- */
  const toastOptions = {
    style: {
      background: '#16161a', color: '#f0ece4', border: '1px solid rgba(201,169,110,0.15)',
      borderRadius: '14px', fontSize: '0.8125rem', fontFamily: 'Inter, system-ui',
    },
    success: { iconTheme: { primary: '#C9A96E', secondary: '#0A0A0F' } as const },
  };

  /* ---------- LOGIN ---------- */
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-luxury relative flex items-center justify-center p-4">
        <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
          <div className="orb" style={{ width: 400, height: 400, top: '-10%', left: '10%', background: 'rgba(201, 169, 110, 0.04)', animationDelay: '0s', animationDuration: '22s' }} />
          <div className="orb" style={{ width: 300, height: 300, bottom: '10%', right: '5%', background: 'rgba(139, 92, 246, 0.04)', animationDelay: '4s', animationDuration: '18s' }} />
          <div className="orb" style={{ width: 250, height: 250, top: '40%', left: '60%', background: 'rgba(52, 211, 153, 0.03)', animationDelay: '8s', animationDuration: '25s' }} />
        </div>
        <Toaster position="top-center" toastOptions={toastOptions} />
        <LoginForm
          authPhone={authPhone}
          authName={authName}
          authLoading={authLoading}
          onPhoneChange={setAuthPhone}
          onNameChange={setAuthName}
          onSubmit={handlePhoneAuth}
        />
      </div>
    );
  }

  /* ---------- DASHBOARD ---------- */
  const renderView = () => {
    switch (activeNav) {
      case 'send':
        return (
          <div className="space-y-6">
            <SendMoneyForm
              recipient={recipient}
              amount={amount}
              note={note}
              transferring={transferring}
              onChange={(field, value) => {
                if (field === 'recipient') setRecipient(value);
                else if (field === 'amount') setAmount(value);
                else setNote(value);
              }}
              onSubmit={handleSendMoney}
            />
            <PendingRequests
              requests={incomingRequests}
              settlingId={settlingId}
              onSettle={handleSettleRequest}
            />
          </div>
        );
      case 'request':
        return (
          <div className="space-y-6">
            <RequestPaymentForm
              requestTarget={requestTarget}
              requestAmount={requestAmount}
              requestNote={requestNote}
              requesting={requesting}
              onChange={(field, value) => {
                if (field === 'target') setRequestTarget(value);
                else if (field === 'amount') setRequestAmount(value);
                else setRequestNote(value);
              }}
              onSubmit={handleCreateRequest}
            />
            <PendingRequests
              requests={incomingRequests}
              settlingId={settlingId}
              onSettle={handleSettleRequest}
            />
            <OutgoingRequests requests={outgoingRequests} />
          </div>
        );
      case 'history':
        return (
          <div className="space-y-6">
            <TransactionLedger
              ledger={ledger}
              loading={loading}
              onRefresh={() => refreshData(currentUser.id)}
            />
            <StatsRow ledgerCount={ledger.length} pendingCount={pendingCount} />
          </div>
        );
      case 'settings':
        return <SettingsView user={currentUser} wallet={wallet} />;
      case 'analytics':
        return <AnalyticsView ledger={ledger} />;
      case 'contacts':
        return (
          <RecentContacts
            ledger={ledger}
            onSendTo={(target) => { setRecipient(target); setActiveNav('send'); }}
          />
        );
      case 'budget':
        return <BudgetTracker ledger={ledger} />;
      case 'qr':
        return <QRPayment user={currentUser} balance={wallet?.balance || '0'} />;
      case 'split':
        return <BillSplitter ledger={ledger} user={currentUser} onSendTo={(target) => { setRecipient(target); setActiveNav('send'); }} />;
      case 'export':
        return <TransactionExport ledger={ledger} />;
      case 'dashboard':
      default:
        return (
          <div className="space-y-6">
            <BalanceCard
              wallet={wallet}
              user={currentUser}
              onQuickSend={() => setActiveNav('send')}
              onQuickRequest={() => setActiveNav('request')}
            />
            <PendingRequests
              requests={incomingRequests}
              settlingId={settlingId}
              onSettle={handleSettleRequest}
            />
            <RecentContacts
              ledger={ledger}
              onSendTo={(target) => { setRecipient(target); setActiveNav('send'); }}
            />
            <StatsRow ledgerCount={ledger.length} pendingCount={pendingCount} />
            <TransactionLedger
              ledger={ledger}
              loading={loading}
              onRefresh={() => refreshData(currentUser.id)}
            />
          </div>
        );
    }
  };

  return (
    <>
      <Toaster position="top-center" toastOptions={toastOptions} />
      <Layout
        user={currentUser}
        loading={loading}
        pendingCount={pendingCount}
        onRefresh={() => refreshData(currentUser.id)}
        onLogout={handleLogout}
        active={activeNav}
        onNavigate={setActiveNav}
      >
        {renderView()}
      </Layout>
    </>
  );
}