import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bell,
  Bot,
  PlusCircle,
  Target,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { BudgetSummary, NotificationItem, SavingsGoal, Transaction } from '../types';
import { Button, Card, EmptyState, LoadingSpinner } from '../components/UI';

export function OverviewPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [budgetData, setBudgetData] = useState<BudgetSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    Promise.all([
      apiRequest<BudgetSummary>('/budgets'),
      apiRequest<{ transactions: Transaction[] }>('/transactions?limit=5'),
      apiRequest<{ goals: SavingsGoal[] }>('/goals'),
      apiRequest<{ notifications: NotificationItem[] }>('/notifications'),
    ])
      .then(([b, t, g, n]) => {
        setBudgetData(b);
        setTransactions(t.transactions);
        setGoals(g.goals);
        setNotifications(n.notifications.slice(0, 4));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your financial overview..." />;

  const currency = user?.preferredCurrency || 'INR';
  const totalLimit = budgetData?.summary.totalLimit || user?.monthlyIncomeBudget || 0;
  const totalSpent = budgetData?.summary.totalSpent || 0;
  const remaining = Math.max(0, totalLimit - totalSpent);
  const pct = totalLimit > 0 ? Math.min(100, (totalSpent / totalLimit) * 100) : 0;
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
  const dailySafePace = remaining / daysLeft;
  const barColor = pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-[#2563FF]';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl uppercase">
            Hello, {user?.displayName}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Here is your personal student budget snapshot.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/dashboard/transactions">
            <Button>
              <PlusCircle className="w-4 h-4" /> Add Expense
            </Button>
          </Link>
          <Link to="/dashboard/assistant">
            <Button variant="secondary">
              <Bot className="w-4 h-4" /> Ask AI
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)] mb-1">
            Monthly Budget
          </p>
          <p className="text-2xl font-bold">
            {currency} {totalLimit.toLocaleString()}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {pct.toFixed(1)}% consumed
          </p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)] mb-1">
            Total Spent
          </p>
          <p className="text-2xl font-bold text-[#2563FF]">
            {currency} {totalSpent.toLocaleString()}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">Current month</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)] mb-1">
            Remaining Budget
          </p>
          <p className="text-2xl font-bold text-emerald-500">
            {currency} {remaining.toLocaleString()}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            ~{currency} {dailySafePace.toFixed(0)}/day safe pace ({daysLeft}d left)
          </p>
          <div className="w-full h-1.5 bg-[var(--bg-secondary)] rounded-full mt-2 overflow-hidden">
            <div
              className={`h-full ${barColor} rounded-full transition-all`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-base">Recent Transactions</h2>
            <Link
              to="/dashboard/transactions"
              className="text-xs text-[#2563FF] hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {transactions.length === 0 ? (
            <EmptyState
              icon={<Wallet className="w-5 h-5" />}
              title="No expenses yet"
              description="Log your first expense to see AI categorisation and spending trends."
              action={
                <Link to="/dashboard/transactions">
                  <Button>Log First Expense</Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[var(--border-color)]">
              {transactions.map((tx) => (
                <div key={tx._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{tx.description}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {tx.category} • {new Date(tx.date).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-sm font-semibold shrink-0">
                    {tx.currency} {tx.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Active Savings Goals & Alerts */}
        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-base">Active Savings Goals</h2>
              <Link
                to="/dashboard/goals"
                className="text-xs text-[#2563FF] hover:underline inline-flex items-center gap-1"
              >
                Manage <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {goals.length === 0 ? (
              <EmptyState
                icon={<Target className="w-5 h-5" />}
                title="No savings goals yet"
                description="Create a goal to build consistent saving habits."
                action={
                  <Link to="/dashboard/goals">
                    <Button variant="secondary">Create Goal</Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {goals.slice(0, 3).map((g) => (
                  <div key={g._id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{g.title}</span>
                      <span className="text-[var(--text-secondary)]">{g.progressPercent}%</span>
                    </div>
                    <div className="w-full h-2 bg-[var(--bg-secondary)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#2563FF] rounded-full"
                        style={{ width: `${g.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Bell className="w-4 h-4 text-[#2563FF]" />
              <h2 className="font-semibold text-base">Alerts & Reminders</h2>
            </div>
            {notifications.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                No new alerts. You are all caught up!
              </p>
            ) : (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n._id}
                    className="p-3 rounded-xl bg-[var(--bg-secondary)] text-xs space-y-0.5"
                  >
                    <p className="font-semibold">{n.title}</p>
                    <p className="text-[var(--text-secondary)]">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
