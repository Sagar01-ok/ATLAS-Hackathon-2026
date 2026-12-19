import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import { SUPPORTED_CURRENCIES, SupportedCurrency, User } from '../types';
import { Button, Card } from '../components/UI';

export function OnboardingPage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [preferredCurrency, setPreferredCurrency] = useState<SupportedCurrency>(
    user?.preferredCurrency || 'INR'
  );
  const [monthlyIncomeBudget, setMonthlyIncomeBudget] = useState(
    String(user?.monthlyIncomeBudget || 10000)
  );
  const [budgetPeriod, setBudgetPeriod] = useState<'monthly' | 'weekly'>(
    user?.budgetPeriod || 'monthly'
  );
  const [goalsText, setGoalsText] = useState('Emergency fund, New laptop');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const financialGoals = goalsText
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);

      const res = await apiRequest<{ success: boolean; user: User }>('/users/profile', {
        method: 'PUT',
        body: JSON.stringify({
          displayName,
          preferredCurrency,
          monthlyIncomeBudget: Number(monthlyIncomeBudget) || 0,
          budgetPeriod,
          financialGoals,
          onboardingCompleted: true,
        }),
      });
      setUser(res.user);
      showToast('Profile setup complete!', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg-primary)]">
      <Card className="w-full max-w-lg p-6 sm:p-8">
        <h1 className="font-display text-3xl uppercase mb-1">Personalise SpendSmart</h1>
        <p className="text-sm text-[var(--text-secondary)] mb-6">
          Tell us just enough to tailor your student budget coach. No bank credentials required.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">Display Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Preferred Currency</label>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value as SupportedCurrency)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Budget Period</label>
              <select
                value={budgetPeriod}
                onChange={(e) => setBudgetPeriod(e.target.value as 'monthly' | 'weekly')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">
              Monthly Allowance / Income Budget ({preferredCurrency})
            </label>
            <input
              type="number"
              min={0}
              required
              value={monthlyIncomeBudget}
              onChange={(e) => setMonthlyIncomeBudget(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">
              Financial Goals (comma-separated)
            </label>
            <input
              type="text"
              value={goalsText}
              onChange={(e) => setGoalsText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
            />
          </div>

          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? 'Saving...' : 'Go to Dashboard'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
