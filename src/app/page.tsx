'use client';

import React, { useState, useCallback } from 'react';
import toast from 'react-hot-toast';

interface UserData {
  id: string;
  name: string;
  phone: string;
  email: string;
}

interface WalletData {
  id: string;
  balance: string;
  currency: string;
}

interface LedgerItem {
  id: string;
  transactionId: string;
  type: 'DEBIT' | 'CREDIT';
  amount: string;
  balanceAfter: string;
  description: string;
  transactionType: string;
  status: string;
  createdAt: string;
}

interface MoneyRequestItem {
  id: string;
  amount: string;
  note: string;
  status: string;
  requester: { id: string; name: string; phone: string };
  createdAt: string;
}

const isValidBDPhone = (phone: string) => {
  return /^(?:\+880|880|0)(1[3-9]\d{8})$/.test(phone.trim());
};

export default function WalletDashboard() {
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);
  const [authPhone, setAuthPhone] = useState('');
  const [authName, setAuthName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [ledger, setLedger] = useState<LedgerItem[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<MoneyRequestItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [transferring, setTransferring] = useState(false);

  const [requestTarget, setRequestTarget] = useState('');
  const [requestAmount, setRequestAmount] = useState('');
  const [requestNote, setRequestNote] = useState('');
  const [requesting, setRequesting] = useState(false);

  const refreshData = useCallback(async (userId: string) => {
    if (!userId) return;
    try {
      setLoading(true);
      const [walletRes, reqRes] = await Promise.all([
        fetch(`/api/wallet?userId=${userId}`),
        fetch(`/api/requests?userId=${userId}`)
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
      }
    } catch {
      toast.error('Failed to sync wallet data');
    } finally {
      setLoading(false);
    }
  }, []);

  const handlePhoneAuth = async (e?: React.FormEvent, customName?: string, customPhone?: string) => {
    if (e) e.preventDefault();
    const phoneToSubmit = customPhone || authPhone;
    const nameToSubmit = customName || authName;

    if (!phoneToSubmit) {
      toast.error('Please enter a phone number.');
      return;
    }

    if (!isValidBDPhone(phoneToSubmit)) {
      toast.error('Please enter a valid Bangladeshi phone number (e.g. 017XXXXXXXX or +88017XXXXXXXX)');
      return;
    }

    setAuthLoading(true);
    const toastId = toast.loading('Authenticating...');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phoneToSubmit,
          name: nameToSubmit
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (data.isNewUser) {
        toast.success(`🎉 ${data.message}`, { id: toastId, duration: 5000 });
      } else {
        toast.success(`👋 ${data.message}`, { id: toastId, duration: 4000 });
      }

      setCurrentUser(data.user);
      refreshData(data.user.id);
      setAuthPhone('');
      setAuthName('');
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
      toast.error('Please enter a valid recipient and positive amount.');
      return;
    }

    const isPhoneNumber = /^\+?\d+$/.test(recipient.trim());
    if (isPhoneNumber && !isValidBDPhone(recipient)) {
      toast.error('Please enter a valid Bangladeshi phone number (e.g. 017XXXXXXXX or +88017XXXXXXXX)');
      return;
    }

    setTransferring(true);
    const idempotencyKey = crypto.randomUUID();
    const toastId = toast.loading('Executing ACID transfer with row lock...');

    try {
      const res = await fetch('/api/transfers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-idempotency-key': idempotencyKey
        },
        body: JSON.stringify({
          senderUserId: currentUser.id,
          recipientPhoneOrId: recipient,
          amount: parseFloat(amount).toFixed(2),
          description: note
        })
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error);

      toast.success(
        `Successfully sent BDT ${parseFloat(amount).toLocaleString()} to ${result.data.recipientName}!`,
        { id: toastId, duration: 4000 }
      );

      setRecipient('');
      setAmount('');
      setNote('');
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
      toast.error('Please enter a valid Bangladeshi phone number (e.g. 017XXXXXXXX or +88017XXXXXXXX)');
      return;
    }

    setRequesting(true);
    const toastId = toast.loading('Sending money request...');
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requesterId: currentUser.id,
          payerPhoneOrId: requestTarget,
          amount: parseFloat(requestAmount).toFixed(2),
          note: requestNote
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success('Money request dispatched!', { id: toastId });
      setRequestTarget('');
      setRequestAmount('');
      setRequestNote('');
    } catch (err: any) {
      toast.error(err.message, { id: toastId });
    } finally {
      setRequesting(false);
    }
  };

  const handleSettleRequest = async (requestId: string, action: 'APPROVE' | 'REJECT') => {
    if (!currentUser) return;
    const toastId = toast.loading(`${action === 'APPROVE' ? 'Approving and transferring...' : 'Rejecting...'}`);
    try {
      const res = await fetch(`/api/requests/${requestId}/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payerUserId: currentUser.id })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success(`Request ${action.toLowerCase()}d!`, { id: toastId });
      refreshData(currentUser.id);
    } catch (err: any) {
      toast.error(err.message, { id: toastId });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 font-sans">

      {/* Header */}
      <header className="max-w-7xl mx-auto space-y-4 pb-8 border-b border-slate-800">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse"></span>
              <h1 className="text-2xl font-bold tracking-tight">Enterprise P2P Ledger</h1>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Smart Phone Auth • ACID Transactions • Concurrency Lock • Double-Entry Audit
            </p>
          </div>

          {/* Quick Demo Switchers */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-900 p-2 rounded-xl border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 px-2 uppercase tracking-wider">Demo Presets:</span>
            <button
              onClick={() => handlePhoneAuth(undefined, 'Alice Tan', '01711111111')}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-500 transition shadow-sm"
            >
              Alice (01711111111)
            </button>
            <button
              onClick={() => handlePhoneAuth(undefined, 'Bob Rahman', '01822222222')}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 transition shadow-sm"
            >
              Bob (01822222222)
            </button>
          </div>
        </div>

        {/* Top Bar for Logged-In User */}
        {currentUser && (
          <div className="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold">
                {currentUser.name.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-white">{currentUser.name}</span>
                  <span className="px-2 py-0.5 text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                    Active Session
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-mono">{currentUser.phone}</p>
              </div>
            </div>
            <button
              onClick={() => {
                setCurrentUser(null);
                setWallet(null);
                setLedger([]);
                setIncomingRequests([]);
                toast('Logged out of active wallet');
              }}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            >
              Logout / Switch
            </button>
          </div>
        )}
      </header>

      {/* Screen 1: Login Form Card (Displayed only when NOT logged in) */}
      {!currentUser ? (
        <div className="max-w-md mx-auto mt-16 p-8 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl">
          <div className="text-center mb-6">
            <div className="h-12 w-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto mb-3 font-bold text-xl">
              ৳
            </div>
            <h2 className="text-xl font-bold text-white">Access Your Wallet</h2>
            <p className="text-xs text-slate-400 mt-1">Enter your phone number to login or auto-register with BDT 100,000</p>
          </div>

          <form onSubmit={handlePhoneAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Your Name (Optional for new users)</label>
              <input
                type="text"
                placeholder="e.g. Alice"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Phone Number</label>
              <input
                type="text"
                required
                placeholder="e.g. 01711111111"
                value={authPhone}
                onChange={(e) => setAuthPhone(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 font-semibold text-sm transition flex justify-center items-center gap-2 shadow-lg shadow-indigo-600/20"
            >
              {authLoading ? 'Authenticating...' : 'Login / Auto-Register'}
            </button>
          </form>
        </div>
      ) : (
        /* Screen 2: Full Dashboard (Displayed only when logged in) */
        <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
          
          {/* Left Column: Balance & Action Forms */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Balance Card */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-850 p-6 rounded-2xl border border-slate-800 shadow-xl relative overflow-hidden">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Available Balance</p>
                  <h2 className="text-3xl font-extrabold text-white mt-1">
                    BDT {wallet ? Number(wallet.balance).toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0.00'}
                  </h2>
                </div>
                <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Live
                </span>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800/80 flex justify-between text-xs text-slate-400">
                <div>
                  <span className="block text-slate-500">Account Holder</span>
                  <span className="font-semibold text-slate-200">{currentUser.name}</span>
                </div>
                <div className="text-right">
                  <span className="block text-slate-500">Phone</span>
                  <span className="font-semibold text-slate-200">{currentUser.phone}</span>
                </div>
              </div>
            </div>

            {/* Transfer Funds Form */}
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                Transfer Funds
              </h3>
              <form onSubmit={handleSendMoney} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Recipient Phone or User ID</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 01822222222"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Amount (BDT)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Reference Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Dinner split"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={transferring}
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 font-semibold text-sm transition flex justify-center items-center gap-2 shadow-lg shadow-indigo-600/20"
                >
                  {transferring ? 'Executing ACID Lock...' : 'Send Money Safely'}
                </button>
              </form>
            </div>

            {/* Request Payment Form */}
          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg">
            <h3 className="text-lg font-bold text-white mb-4">Request Payment</h3>
            <form onSubmit={handleCreateRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">From Phone / User ID</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 01711111111"
                  value={requestTarget}
                  onChange={(e) => setRequestTarget(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Amount (BDT)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  placeholder="0.00"
                  value={requestAmount}
                  onChange={(e) => setRequestAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* 🔥 এই রেফারেন্স ফিল্ডটি এখানে যোগ করা হয়েছে */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Reference / Note (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Dinner split / Room rent"
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={requesting}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 font-semibold text-sm transition"
              >
                {requesting ? 'Sending Request...' : 'Create Request'}
              </button>
            </form>
          </div>
          </div>

          {/* Right Column: Inbound Requests & Ledger Audit */}
          <div className="lg:col-span-2 space-y-6">

            {/* Pending Requests */}
            {incomingRequests.length > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/30 p-5 rounded-2xl">
                <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span>Action Required: Pending Requests</span>
                  <span className="px-2 py-0.5 text-xs bg-amber-500 text-slate-950 font-extrabold rounded-full">
                    {incomingRequests.length}
                  </span>
                </h3>
                <div className="space-y-3">
                  {incomingRequests.map((req) => (
                    <div key={req.id} className="flex items-center justify-between bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
                      <div>
                        <p className="font-semibold text-sm text-slate-200">
                          {req.requester.name} requested <span className="text-amber-400 font-bold">BDT {Number(req.amount).toLocaleString()}</span>
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">{req.note || 'No note provided'}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSettleRequest(req.id, 'APPROVE')}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleSettleRequest(req.id, 'REJECT')}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-rose-900/50 text-rose-400 transition"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ledger Audit Table */}
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-bold text-white">Double-Entry Ledger Audit</h3>
                  <p className="text-xs text-slate-400">Verifiable, immutable record of debits and credits</p>
                </div>
                <button
                  onClick={() => refreshData(currentUser.id)}
                  className="p-2 text-slate-400 hover:text-white rounded-lg bg-slate-800 hover:bg-slate-700 transition"
                  title="Refresh Ledger"
                >
                  <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-400 border-b border-slate-800 uppercase tracking-wider">
                    <tr>
                      <th className="pb-3 px-2">Type</th>
                      <th className="pb-3 px-2">Description</th>
                      <th className="pb-3 px-2 text-right">Amount</th>
                      <th className="pb-3 px-2 text-right">Post Balance</th>
                      <th className="pb-3 px-2 text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {ledger.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500 font-sans">
                          No transactions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      ledger.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-850/50 transition">
                          <td className="py-3 px-2">
                            <span
                              className={`px-2 py-0.5 rounded font-semibold font-sans ${
                                entry.type === 'CREDIT'
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              }`}
                            >
                              {entry.type}
                            </span>
                          </td>
                          <td className="py-3 px-2 font-sans text-slate-300 max-w-[180px] truncate">
                            {entry.description || entry.transactionType}
                          </td>
                          <td
                            className={`py-3 px-2 text-right font-bold ${
                              entry.type === 'CREDIT' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {entry.type === 'CREDIT' ? '+' : '-'}
                            {Number(entry.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-2 text-right text-slate-400">
                            BDT {Number(entry.balanceAfter).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-2 text-right text-slate-500 font-sans">
                            {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}