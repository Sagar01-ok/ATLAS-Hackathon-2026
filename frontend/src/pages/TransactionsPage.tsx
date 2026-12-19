import React, { useCallback, useEffect, useState } from 'react';
import { Sparkles, Trash2, Search, Receipt } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import {
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
  Transaction,
} from '../types';
import { Button, Card, EmptyState, LoadingSpinner } from '../components/UI';

const QUICK_PRESETS: Array<{ label: string; category: ExpenseCategory }> = [
  { label: 'Canteen chai & snack', category: 'Food' },
  { label: 'Auto / Metro commute', category: 'Transport' },
  { label: 'Printouts & stationery', category: 'Education' },
  { label: 'Monthly subscription', category: 'Subscriptions' },
];

export function TransactionsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');

  // Form state
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<SupportedCurrency>(
    user?.preferredCurrency || 'INR'
  );
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);

  // AI Categorisation state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInfo, setAiInfo] = useState<{
    explanation: string;
    insight: string;
    confidence: 'high' | 'medium' | 'low';
    source: 'gemini' | 'fallback';
  } | null>(null);

  const fetchTransactions = useCallback(async () => {
    try {
      const params = new URLSearchParams({ sortBy, sortOrder: 'desc' });
      if (search) params.set('search', search);
      if (filterCategory !== 'All') params.set('category', filterCategory);
      const data = await apiRequest<{ transactions: Transaction[] }>(
        `/transactions?${params.toString()}`
      );
      setTransactions(data.transactions);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load transactions', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, filterCategory, sortBy, showToast]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleAICategorise = async () => {
    if (!description.trim()) {
      showToast('Enter an expense description first.', 'info');
      return;
    }
    setAiLoading(true);
    try {
      const res = await apiRequest<{
        category: ExpenseCategory;
        explanation: string;
        insight: string;
        confidence: 'high' | 'medium' | 'low';
        source: 'gemini' | 'fallback';
      }>('/ai/categorise', {
        method: 'POST',
        body: JSON.stringify({
          description,
          amount: amount ? Number(amount) : undefined,
          currency,
        }),
      });
      setCategory(res.category);
      setAiInfo({
        explanation: res.explanation,
        insight: res.insight,
        confidence: res.confidence,
        source: res.source,
      });
      showToast(`Suggested: ${res.category} (${res.source})`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI categorisation failed', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/transactions', {
        method: 'POST',
        body: JSON.stringify({
          description,
          amount: Number(amount),
          currency,
          category,
          date,
          notes: notes || undefined,
          isRecurring,
          aiSuggested: Boolean(aiInfo),
          aiConfidence: aiInfo?.confidence,
          aiExplanation: aiInfo?.explanation,
        }),
      });
      showToast('Expense added!', 'success');
      setDescription('');
      setAmount('');
      setNotes('');
      setIsRecurring(false);
      setAiInfo(null);
      fetchTransactions();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add expense', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/transactions/${id}`, { method: 'DELETE' });
      showToast('Expense deleted', 'info');
      fetchTransactions();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl uppercase">Transactions</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Log expenses and let SpendSmart AI categorise them automatically.
        </p>
      </div>

      {/* Add Expense Form */}
      <Card>
        <h2 className="font-semibold text-base mb-4">Add New Expense</h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Description</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Bought lunch and a cold drink at college"
                  className="flex-1 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAICategorise}
                  disabled={aiLoading}
                >
                  <Sparkles className="w-4 h-4 text-[#2563FF]" />
                  {aiLoading ? 'Analysing...' : 'AI Categorise'}
                </Button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Amount & Currency</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="150"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
                />
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
                  className="px-2.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {aiInfo && (
            <div className="p-3 rounded-xl bg-[#2563FF]/10 border border-[#2563FF]/30 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#2563FF]">
                  AI Suggestion ({aiInfo.source === 'gemini' ? 'Gemini AI' : 'Rule-based Fallback'})
                  • Confidence: {aiInfo.confidence}
                </span>
              </div>
              <p>{aiInfo.explanation}</p>
              {aiInfo.insight && <p className="text-[var(--text-secondary)]">{aiInfo.insight}</p>}
            </div>
          )}

          <div className="grid sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Notes (optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional note"
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                />
                Recurring
              </label>
              <Button type="submit">Save Expense</Button>
            </div>
          </div>
        </form>
      </Card>

      {/* Filters & List */}
      <Card>
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
            />
          </div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
          >
            <option value="All">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'amount')}
            className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
          >
            <option value="date">Sort by Date</option>
            <option value="amount">Sort by Amount</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={<Receipt className="w-5 h-5" />}
            title="No matching transactions"
            description="Add an expense above or adjust your search filters."
          />
        ) : (
          <div className="divide-y divide-[var(--border-color)]">
            {transactions.map((tx) => (
              <div key={tx._id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{tx.description}</p>
                    {tx.isRecurring && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#2563FF]/10 text-[#2563FF]">
                        Recurring
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {tx.category} • {new Date(tx.date).toLocaleDateString()}
                    {tx.notes ? ` • ${tx.notes}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-semibold">
                    {tx.currency} {tx.amount.toLocaleString()}
                  </span>
                  <button
                    onClick={() => handleDelete(tx._id)}
                    className="p-1.5 text-[var(--text-secondary)] hover:text-red-500 cursor-pointer"
                    aria-label="Delete transaction"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
