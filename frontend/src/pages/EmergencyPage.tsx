import React, { useCallback, useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import { EmergencyPlanData } from '../types';
import { Button, Card, LoadingSpinner } from '../components/UI';

export function EmergencyPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [plan, setPlan] = useState<EmergencyPlanData | null>(null);
  const [loading, setLoading] = useState(true);

  const [targetAmount, setTargetAmount] = useState('5000');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [monthlyPlan, setMonthlyPlan] = useState('500');

  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');

  const fetchPlan = useCallback(async () => {
    try {
      const res = await apiRequest<{ plan: EmergencyPlanData }>('/emergency');
      setPlan(res.plan);
      setTargetAmount(String(res.plan.targetAmount));
      setCurrentAmount(String(res.plan.currentAmount));
      setMonthlyPlan(String(res.plan.monthlyContributionPlan));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load emergency plan', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/emergency', {
        method: 'PUT',
        body: JSON.stringify({
          targetAmount: Number(targetAmount),
          currentAmount: Number(currentAmount),
          currency: user?.preferredCurrency || 'INR',
          monthlyContributionPlan: Number(monthlyPlan),
        }),
      });
      showToast('Emergency plan updated!', 'success');
      fetchPlan();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update plan', 'error');
    }
  };

  const handleLogUnexpected = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/emergency/unexpected', {
        method: 'POST',
        body: JSON.stringify({
          description: expDesc,
          amount: Number(expAmount),
          deductFromFund: true,
        }),
      });
      showToast('Unexpected expense recorded', 'info');
      setExpDesc('');
      setExpAmount('');
      fetchPlan();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to record expense', 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  const currency = user?.preferredCurrency || 'INR';
  const pct =
    plan && plan.targetAmount > 0
      ? Math.min(100, Math.round((plan.currentAmount / plan.targetAmount) * 100))
      : 0;
  const remainingToRebuild = plan ? Math.max(0, plan.targetAmount - plan.currentAmount) : 0;
  const monthsToRebuild =
    plan && plan.monthlyContributionPlan > 0
      ? Math.ceil(remainingToRebuild / plan.monthlyContributionPlan)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl uppercase">Emergency Expense Planner</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Prepare for unexpected student expenses without derailing your monthly budget.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#2563FF]" />
            <h2 className="font-semibold text-base">Emergency Fund Target</h2>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>
                {currency} {plan?.currentAmount.toLocaleString()} /{' '}
                {plan?.targetAmount.toLocaleString()}
              </span>
              <span className="font-semibold text-[#2563FF]">{pct}%</span>
            </div>
            <div className="w-full h-2.5 bg-[var(--bg-secondary)] rounded-full overflow-hidden">
              <div className="h-full bg-[#2563FF] rounded-full" style={{ width: `${pct}%` }} />
            </div>
            {remainingToRebuild > 0 && monthsToRebuild > 0 && (
              <p className="text-xs text-[var(--text-secondary)] mt-2">
                At {currency} {plan?.monthlyContributionPlan}/month, you can reach your target in ~
                {monthsToRebuild} month(s).
              </p>
            )}
          </div>

          <form onSubmit={handleSavePlan} className="space-y-3 pt-2">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs mb-1">Target</label>
                <input
                  type="number"
                  min={0}
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Current</label>
                <input
                  type="number"
                  min={0}
                  value={currentAmount}
                  onChange={(e) => setCurrentAmount(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs mb-1">Monthly Plan</label>
                <input
                  type="number"
                  min={0}
                  value={monthlyPlan}
                  onChange={(e) => setMonthlyPlan(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
                />
              </div>
            </div>
            <Button type="submit" className="w-full">
              Update Emergency Plan
            </Button>
          </form>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-semibold text-base">Record Unexpected Expense</h2>
          <form onSubmit={handleLogUnexpected} className="flex gap-2">
            <input
              type="text"
              required
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              placeholder="e.g. Laptop charger replacement"
              className="flex-1 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
            />
            <input
              type="number"
              min={1}
              required
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="Amount"
              className="w-28 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
            />
            <Button type="submit">Log</Button>
          </form>

          <div className="divide-y divide-[var(--border-color)]">
            {plan?.unexpectedExpenses.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)] py-4">
                No unexpected expenses recorded.
              </p>
            ) : (
              plan?.unexpectedExpenses.map((e, idx) => (
                <div key={idx} className="py-2.5 flex justify-between text-sm">
                  <span>{e.description}</span>
                  <span className="font-semibold">
                    {currency} {e.amount.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
