import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import { BudgetSummary, EXPENSE_CATEGORIES, ExpenseCategory } from '../types';
import { Button, Card, LoadingSpinner } from '../components/UI';

export function BudgetsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [data, setData] = useState<BudgetSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const [totalLimit, setTotalLimit] = useState('10000');
  const [threshold, setThreshold] = useState('80');
  const [categoryLimits, setCategoryLimits] = useState<Record<string, string>>({});

  const fetchBudget = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<BudgetSummary>(`/budgets?month=${month}`);
      setData(res);
      if (res.budget) {
        setTotalLimit(String(res.budget.totalLimit));
        setThreshold(String(res.budget.alertThresholdPercent));
        const map: Record<string, string> = {};
        for (const cl of res.budget.categoryLimits) {
          map[cl.category] = String(cl.limit);
        }
        setCategoryLimits(map);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load budget', 'error');
    } finally {
      setLoading(false);
    }
  }, [month, showToast]);

  useEffect(() => {
    fetchBudget();
  }, [fetchBudget]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const limitsArray = Object.entries(categoryLimits)
        .filter(([, val]) => Number(val) > 0)
        .map(([category, val]) => ({
          category: category as ExpenseCategory,
          limit: Number(val),
        }));

      await apiRequest('/budgets', {
        method: 'PUT',
        body: JSON.stringify({
          month,
          totalLimit: Number(totalLimit) || 0,
          alertThresholdPercent: Number(threshold) || 80,
          categoryLimits: limitsArray,
        }),
      });
      showToast('Budget saved!', 'success');
      fetchBudget();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save budget', 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  const currency = user?.preferredCurrency || 'INR';
  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl uppercase">Monthly Budget Planner</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Set total and category-specific limits to stay in control.
          </p>
        </div>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm"
        />
      </div>

      {summary && (
        <div className="grid sm:grid-cols-4 gap-4">
          <Card>
            <p className="text-xs text-[var(--text-secondary)]">Total Budget</p>
            <p className="text-xl font-bold mt-1">
              {currency} {summary.totalLimit.toLocaleString()}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--text-secondary)]">Spent</p>
            <p className="text-xl font-bold text-[#2563FF] mt-1">
              {currency} {summary.totalSpent.toLocaleString()}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--text-secondary)]">Remaining</p>
            <p className="text-xl font-bold text-emerald-500 mt-1">
              {currency} {summary.remaining.toLocaleString()}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--text-secondary)]">Consumed</p>
            <p className="text-xl font-bold mt-1">{summary.percentConsumed}%</p>
          </Card>
        </div>
      )}

      <Card>
        <h2 className="font-semibold text-base mb-4">Configure Budget ({month})</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">
                Total Monthly Limit ({currency})
              </label>
              <input
                type="number"
                min={0}
                required
                value={totalLimit}
                onChange={(e) => setTotalLimit(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Alert Threshold (%)</label>
              <input
                type="number"
                min={10}
                max={100}
                required
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
          </div>

          <div className="pt-2">
            <h3 className="text-sm font-medium mb-3">Category Limits (Optional)</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {EXPENSE_CATEGORIES.map((cat) => {
                const spent = summary?.spentByCategory[cat] || 0;
                const limit = Number(categoryLimits[cat] || 0);
                const pct = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
                return (
                  <div
                    key={cat}
                    className="p-3 rounded-xl border border-[var(--border-color)] space-y-2"
                  >
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{cat}</span>
                      <span className="text-[var(--text-secondary)]">
                        Spent: {currency} {spent.toLocaleString()}
                      </span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      placeholder="No limit"
                      value={categoryLimits[cat] || ''}
                      onChange={(e) =>
                        setCategoryLimits((prev) => ({ ...prev, [cat]: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] text-xs"
                    />
                    {limit > 0 && (
                      <div className="w-full h-1.5 bg-[var(--bg-secondary)] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 90 ? 'bg-red-500' : 'bg-[#2563FF]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <Button type="submit">Save Budget Plan</Button>
        </form>
      </Card>
    </div>
  );
}
