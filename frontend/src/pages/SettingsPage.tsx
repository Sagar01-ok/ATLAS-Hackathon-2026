import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import { SUPPORTED_CURRENCIES, SupportedCurrency, User } from '../types';
import { Button, Card } from '../components/UI';

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [preferredCurrency, setPreferredCurrency] = useState<SupportedCurrency>(
    user?.preferredCurrency || 'INR'
  );
  const [monthlyIncomeBudget, setMonthlyIncomeBudget] = useState(
    String(user?.monthlyIncomeBudget || 0)
  );
  const [weeklyReminder, setWeeklyReminder] = useState(
    user?.reminderPreferences?.weeklyReportEnabled ?? true
  );

  // Currency converter state
  const [convAmount, setConvAmount] = useState('100');
  const [convFrom, setConvFrom] = useState<SupportedCurrency>('USD');
  const [convTo, setConvTo] = useState<SupportedCurrency>('INR');
  const [convResult, setConvResult] = useState<{
    convertedAmount: number;
    rate: number;
    source: string;
    timestamp: string;
    isFallback: boolean;
  } | null>(null);

  useEffect(() => {
    apiRequest<{
      convertedAmount: number;
      rate: number;
      source: string;
      timestamp: string;
      isFallback: boolean;
    }>(`/currency/convert?amount=${convAmount || 0}&from=${convFrom}&to=${convTo}`)
      .then(setConvResult)
      .catch(() => {});
  }, [convAmount, convFrom, convTo]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ user: User }>('/users/profile', {
        method: 'PUT',
        body: JSON.stringify({
          displayName,
          preferredCurrency,
          monthlyIncomeBudget: Number(monthlyIncomeBudget),
          reminderPreferences: { weeklyReportEnabled: weeklyReminder },
        }),
      });
      setUser(res.user);
      showToast('Settings saved!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure? This permanently deletes your account and all data.')) {
      return;
    }
    try {
      await apiRequest('/users/account', { method: 'DELETE' });
      await logout();
      showToast('Account deleted.', 'info');
      navigate('/');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete account', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-3xl uppercase">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage your profile, currency preferences, reminders, and privacy.
        </p>
      </div>

      <Card>
        <h2 className="font-semibold text-base mb-4">Profile & Preferences</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Preferred Currency</label>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value as SupportedCurrency)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Monthly Allowance / Budget</label>
            <input
              type="number"
              value={monthlyIncomeBudget}
              onChange={(e) => setMonthlyIncomeBudget(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={weeklyReminder}
              onChange={(e) => setWeeklyReminder(e.target.checked)}
            />
            Enable in-app weekly spending report reminders
          </label>

          <Button type="submit">Save Changes</Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold text-base mb-3">Currency Converter (ECB Reference Rates)</h2>
        <div className="grid sm:grid-cols-3 gap-3 mb-3">
          <input
            type="number"
            min={0}
            value={convAmount}
            onChange={(e) => setConvAmount(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
          />
          <select
            value={convFrom}
            onChange={(e) => setConvFrom(e.target.value as SupportedCurrency)}
            className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
          >
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={convTo}
            onChange={(e) => setConvTo(e.target.value as SupportedCurrency)}
            className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
          >
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        {convResult && (
          <div className="text-sm space-y-1">
            <p className="font-semibold text-[#2563FF]">
              {convAmount || 0} {convFrom} = {convResult.convertedAmount.toLocaleString()} {convTo}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Source: {convResult.source} • Date: {convResult.timestamp}
            </p>
          </div>
        )}
      </Card>

      <Card className="border-red-500/30">
        <h2 className="font-semibold text-base text-red-500 mb-2">Danger Zone</h2>
        <p className="text-xs text-[var(--text-secondary)] mb-4">
          Permanently delete your SpendSmart account and all transactions, budgets, goals, and AI
          conversations.
        </p>
        <Button variant="danger" onClick={handleDeleteAccount}>
          Delete Account & All Data
        </Button>
      </Card>
    </div>
  );
}
