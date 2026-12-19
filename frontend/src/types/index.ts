export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Education',
  'Entertainment',
  'Shopping',
  'Subscriptions',
  'Health',
  'Personal care',
  'Travel',
  'Miscellaneous',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const SUPPORTED_CURRENCIES = [
  'INR',
  'USD',
  'EUR',
  'GBP',
  'AED',
  'JPY',
  'CAD',
  'AUD',
] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export interface User {
  id: string;
  email: string;
  displayName: string;
  preferredCurrency: SupportedCurrency;
  monthlyIncomeBudget: number;
  budgetPeriod: 'monthly' | 'weekly';
  financialGoals: string[];
  onboardingCompleted: boolean;
  reminderPreferences: {
    weeklyReportEnabled: boolean;
    budgetAlertsEnabled: boolean;
    browserNotificationsEnabled: boolean;
  };
  createdAt: string;
}

export interface Transaction {
  _id: string;
  description: string;
  amount: number;
  currency: SupportedCurrency;
  category: ExpenseCategory;
  date: string;
  notes?: string;
  isRecurring: boolean;
  aiSuggested: boolean;
  aiConfidence?: 'high' | 'medium' | 'low';
  aiExplanation?: string;
}

export interface BudgetSummary {
  month: string;
  budget: {
    _id: string;
    month: string;
    totalLimit: number;
    alertThresholdPercent: number;
    categoryLimits: Array<{ category: ExpenseCategory; limit: number }>;
  } | null;
  summary: {
    totalLimit: number;
    totalSpent: number;
    remaining: number;
    percentConsumed: number;
    spentByCategory: Record<string, number>;
  };
}

export interface SavingsGoal {
  _id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  currency: SupportedCurrency;
  targetDate: string;
  description?: string;
  remainingAmount: number;
  progressPercent: number;
  daysRemaining: number;
  suggestedWeeklyContribution: number;
}

export interface AIMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'gemini' | 'fallback';
}

export interface AchievementItem {
  code: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface NotificationItem {
  _id: string;
  type: 'weekly_report' | 'budget_alert' | 'achievement' | 'system';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface EmergencyPlanData {
  targetAmount: number;
  currentAmount: number;
  currency: SupportedCurrency;
  monthlyContributionPlan: number;
  unexpectedExpenses: Array<{
    description: string;
    amount: number;
    date: string;
    notes?: string;
  }>;
}
