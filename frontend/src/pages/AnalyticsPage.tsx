import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import { BarChart3, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { Card, EmptyState, LoadingSpinner } from '../components/UI';

interface AnalyticsData {
  dailyTrends: Array<{ date: string; total: number; count: number }>;
  categoryDistribution: Array<{ category: string; total: number; count: number }>;
}

interface WeeklyReport {
  periodStart: string;
  periodEnd: string;
  totalSpending: number;
  transactionCount: number;
  highestCategory: { category: string; amount: number } | null;
  hasPreviousWeekData: boolean;
  weekOverWeekChangePercent: number | null;
  observations: string[];
}

export function AnalyticsPage() {
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [weekly, setWeekly] = useState<WeeklyReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiRequest<AnalyticsData>(`/analytics/overview?days=${days}`),
      apiRequest<{ report: WeeklyReport }>('/analytics/weekly-report'),
    ])
      .then(([a, w]) => {
        setAnalytics(a);
        setWeekly(w.report);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [days]);

  if (loading) return <LoadingSpinner label="Crunching your spending patterns..." />;

  const currency = user?.preferredCurrency || 'INR';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl uppercase">Spending Analytics & Weekly Report</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Traceable insights based on your actual recorded transactions.
          </p>
        </div>
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>

      {/* Weekly Report Summary */}
      {weekly && (
        <Card className="border-[#2563FF]/30">
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="w-4 h-4 text-[#2563FF]" />
            <h2 className="font-semibold text-base">
              Weekly Spending Report ({weekly.periodStart} to {weekly.periodEnd})
            </h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-4 mb-4">
            <div>
              <p className="text-xs text-[var(--text-secondary)]">7-Day Total</p>
              <p className="text-xl font-bold">
                {currency} {weekly.totalSpending.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)]">Transactions</p>
              <p className="text-xl font-bold">{weekly.transactionCount}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)]">Top Category</p>
              <p className="text-xl font-bold text-[#2563FF]">
                {weekly.highestCategory ? weekly.highestCategory.category : '—'}
              </p>
            </div>
          </div>
          <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
            {weekly.observations.map((obs, idx) => (
              <li key={idx}>• {obs}</li>
            ))}
          </ul>
        </Card>
      )}

      {/* Charts */}
      {!analytics || analytics.dailyTrends.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="w-5 h-5" />}
          title="Not enough data yet"
          description="Log a few expenses to unlock daily spending trends and category distribution charts."
        />
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <h3 className="font-semibold text-base mb-4">Daily Spending Trend ({currency})</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.dailyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#2563FF"
                    fill="#2563FF"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <h3 className="font-semibold text-base mb-4">Category Distribution ({currency})</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.categoryDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#2563FF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
