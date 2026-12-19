import React, { useCallback, useEffect, useState } from 'react';
import { Target, Trash2, Plus, Minus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import { SavingsGoal } from '../types';
import { Button, Card, EmptyState, LoadingSpinner } from '../components/UI';

export function GoalsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [description, setDescription] = useState('');
  const [adjustAmounts, setAdjustAmounts] = useState<Record<string, string>>({});

  const fetchGoals = useCallback(async () => {
    try {
      const res = await apiRequest<{ goals: SavingsGoal[] }>('/goals');
      setGoals(res.goals);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load goals', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/goals', {
        method: 'POST',
        body: JSON.stringify({
          title,
          targetAmount: Number(targetAmount),
          currency: user?.preferredCurrency || 'INR',
          targetDate,
          description: description || undefined,
        }),
      });
      showToast('Savings goal created!', 'success');
      setTitle('');
      setTargetAmount('');
      setTargetDate('');
      setDescription('');
      fetchGoals();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create goal', 'error');
    }
  };

  const handleAdjust = async (id: string, type: 'contribution' | 'withdrawal') => {
    const amt = Number(adjustAmounts[id]);
    if (!amt || amt <= 0) {
      showToast('Enter a positive amount.', 'info');
      return;
    }
    try {
      await apiRequest(`/goals/${id}/adjust`, {
        method: 'POST',
        body: JSON.stringify({ amount: amt, type }),
      });
      showToast(type === 'contribution' ? 'Contribution recorded!' : 'Withdrawal recorded!', 'success');
      setAdjustAmounts((prev) => ({ ...prev, [id]: '' }));
      fetchGoals();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update goal', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/goals/${id}`, { method: 'DELETE' });
      showToast('Goal deleted', 'info');
      fetchGoals();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete goal', 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl uppercase">Savings Goals</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Set clear targets, track contributions, and build lasting savings discipline.
        </p>
      </div>

      <Card>
        <h2 className="font-semibold text-base mb-4">Create Savings Goal</h2>
        <form onSubmit={handleCreate} className="grid sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium mb-1">Goal Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. New Laptop"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Target ({user?.preferredCurrency || 'INR'})
            </label>
            <input
              type="number"
              min={1}
              required
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="45000"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Target Date</label>
            <input
              type="date"
              required
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
            />
          </div>
          <Button type="submit">Create Goal</Button>
        </form>
      </Card>

      {goals.length === 0 ? (
        <EmptyState
          icon={<Target className="w-5 h-5" />}
          title="No savings goals yet"
          description="Create your first savings goal above to start tracking your progress."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {goals.map((g) => (
            <Card key={g._id} className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-lg">{g.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {g.daysRemaining} days left • Suggested: {g.currency}{' '}
                    {g.suggestedWeeklyContribution.toLocaleString()}/week
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(g._id)}
                  className="p-1.5 text-[var(--text-secondary)] hover:text-red-500 cursor-pointer"
                  aria-label="Delete goal"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>
                    {g.currency} {g.currentAmount.toLocaleString()} / {g.targetAmount.toLocaleString()}
                  </span>
                  <span className="font-semibold text-[#2563FF]">{g.progressPercent}%</span>
                </div>
                <div className="w-full h-2.5 bg-[var(--bg-secondary)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#2563FF] rounded-full transition-all"
                    style={{ width: `${g.progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  placeholder="Amount"
                  value={adjustAmounts[g._id] || ''}
                  onChange={(e) =>
                    setAdjustAmounts((prev) => ({ ...prev, [g._id]: e.target.value }))
                  }
                  className="flex-1 px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
                />
                <Button
                  type="button"
                  onClick={() => handleAdjust(g._id, 'contribution')}
                  className="px-3 py-1.5"
                >
                  <Plus className="w-4 h-4" /> Add
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleAdjust(g._id, 'withdrawal')}
                  className="px-3 py-1.5"
                >
                  <Minus className="w-4 h-4" /> Withdraw
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
