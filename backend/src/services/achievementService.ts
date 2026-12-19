import mongoose from 'mongoose';
import { Achievement } from '../models/Achievement.js';
import { Notification } from '../models/Notification.js';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { SavingsGoal } from '../models/SavingsGoal.js';

export interface AchievementDef {
  code: string;
  title: string;
  description: string;
}

export const ACHIEVEMENT_DEFINITIONS: AchievementDef[] = [
  {
    code: 'FIRST_EXPENSE',
    title: 'First Expense',
    description: 'Recorded your very first expense in SpendSmart.',
  },
  {
    code: 'FIRST_BUDGET',
    title: 'First Budget',
    description: 'Created a monthly budget plan to guide your spending.',
  },
  {
    code: 'SEVEN_DAY_TRACKER',
    title: 'Seven-Day Tracker',
    description: 'Logged expenses across at least 7 distinct days.',
  },
  {
    code: 'SAVINGS_STARTER',
    title: 'Savings Starter',
    description: 'Created a savings goal and made your first contribution.',
  },
  {
    code: 'BUDGET_GUARDIAN',
    title: 'Budget Guardian',
    description: 'Maintained active budget tracking with category limits.',
  },
  {
    code: 'GOAL_ACHIEVER',
    title: 'Goal Achiever',
    description: 'Reached 100% of a savings goal target.',
  },
  {
    code: 'CONSISTENCY_CHAMPION',
    title: 'Consistency Champion',
    description: 'Recorded 20 or more transactions to build lasting awareness.',
  },
];

async function unlock(userId: mongoose.Types.ObjectId, def: AchievementDef): Promise<void> {
  const existing = await Achievement.findOne({ userId, code: def.code });
  if (existing) return;

  await Achievement.create({
    userId,
    code: def.code,
    title: def.title,
    description: def.description,
  });

  await Notification.create({
    userId,
    type: 'achievement',
    title: `Achievement Unlocked: ${def.title}`,
    message: def.description,
  });
}

export async function evaluateAchievements(userIdStr: string): Promise<void> {
  const userId = new mongoose.Types.ObjectId(userIdStr);
  const [txCount, distinctDays, budgetCount, goals] = await Promise.all([
    Transaction.countDocuments({ userId }),
    Transaction.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
        },
      },
      { $count: 'days' },
    ]),
    Budget.countDocuments({ userId }),
    SavingsGoal.find({ userId }),
  ]);

  if (txCount >= 1) {
    await unlock(userId, ACHIEVEMENT_DEFINITIONS[0]);
  }
  if (budgetCount >= 1) {
    await unlock(userId, ACHIEVEMENT_DEFINITIONS[1]);
  }
  const daysCount = distinctDays[0]?.days || 0;
  if (daysCount >= 7) {
    await unlock(userId, ACHIEVEMENT_DEFINITIONS[2]);
  }
  if (goals.some((g) => g.currentAmount > 0)) {
    await unlock(userId, ACHIEVEMENT_DEFINITIONS[3]);
  }
  const budgetsWithCategories = await Budget.countDocuments({
    userId,
    'categoryLimits.0': { $exists: true },
  });
  if (budgetsWithCategories >= 1) {
    await unlock(userId, ACHIEVEMENT_DEFINITIONS[4]);
  }
  if (goals.some((g) => g.currentAmount >= g.targetAmount)) {
    await unlock(userId, ACHIEVEMENT_DEFINITIONS[5]);
  }
  if (txCount >= 20) {
    await unlock(userId, ACHIEVEMENT_DEFINITIONS[6]);
  }
}
