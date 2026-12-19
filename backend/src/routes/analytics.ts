import { Router, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthRequest, requireAuth } from '../middleware/auth.js';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { SavingsGoal } from '../models/SavingsGoal.js';

const router = Router();
router.use(requireAuth);

router.get('/overview', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const days = Math.min(Number(req.query.days) || 30, 365);
    const userId = new mongoose.Types.ObjectId(req.userId);
    const since = new Date();
    since.setDate(since.getDate() - days);

    const [dailyTrends, categoryDist, recurringTxs] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId, date: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: { $gte: since } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Transaction.find({ userId, isRecurring: true }).sort({ date: -1 }).limit(20),
    ]);

    res.json({
      success: true,
      days,
      dailyTrends: dailyTrends.map((d) => ({ date: d._id, total: d.total, count: d.count })),
      categoryDistribution: categoryDist.map((c) => ({
        category: c._id,
        total: c.total,
        count: c.count,
      })),
      recurringExpenses: recurringTxs,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/weekly-report', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);
    const prevWeekStart = new Date(now);
    prevWeekStart.setDate(now.getDate() - 14);

    const [currentWeekTxs, prevWeekTxs, goals, budget] = await Promise.all([
      Transaction.find({ userId, date: { $gte: weekStart, $lte: now } }).sort({ amount: -1 }),
      Transaction.find({ userId, date: { $gte: prevWeekStart, $lt: weekStart } }),
      SavingsGoal.find({ userId }),
      Budget.findOne({ userId, month: now.toISOString().slice(0, 7) }),
    ]);

    const totalSpending = currentWeekTxs.reduce((sum, t) => sum + t.amount, 0);
    const prevWeekTotal = prevWeekTxs.reduce((sum, t) => sum + t.amount, 0);
    const hasPreviousWeekData = prevWeekTxs.length > 0;
    const weekOverWeekChangePercent =
      hasPreviousWeekData && prevWeekTotal > 0
        ? Number((((totalSpending - prevWeekTotal) / prevWeekTotal) * 100).toFixed(1))
        : null;

    const categoryMap: Record<string, number> = {};
    for (const tx of currentWeekTxs) {
      categoryMap[tx.category] = (categoryMap[tx.category] || 0) + tx.amount;
    }
    const highestCategoryEntry = Object.entries(categoryMap).sort((a, b) => b[1] - a[1])[0];

    const observations: string[] = [];
    if (currentWeekTxs.length === 0) {
      observations.push('No expenses recorded in the last 7 days. Log your daily purchases to unlock insights.');
    } else {
      if (highestCategoryEntry) {
        observations.push(
          `Your highest spending category this week is ${highestCategoryEntry[0]} (${highestCategoryEntry[1].toFixed(2)}).`
        );
      }
      const recurringCount = currentWeekTxs.filter((t) => t.isRecurring).length;
      if (recurringCount > 0) {
        observations.push(`You had ${recurringCount} recurring expense(s) this week.`);
      }
      if (weekOverWeekChangePercent !== null) {
        observations.push(
          weekOverWeekChangePercent > 0
            ? `Spending increased by ${weekOverWeekChangePercent}% compared to last week.`
            : `Spending decreased by ${Math.abs(weekOverWeekChangePercent)}% compared to last week.`
        );
      }
    }

    res.json({
      success: true,
      report: {
        periodStart: weekStart.toISOString().slice(0, 10),
        periodEnd: now.toISOString().slice(0, 10),
        totalSpending,
        transactionCount: currentWeekTxs.length,
        highestCategory: highestCategoryEntry
          ? { category: highestCategoryEntry[0], amount: highestCategoryEntry[1] }
          : null,
        mostExpensiveTransaction: currentWeekTxs[0] || null,
        recurringExpenses: currentWeekTxs.filter((t) => t.isRecurring),
        hasPreviousWeekData,
        prevWeekTotal: hasPreviousWeekData ? prevWeekTotal : null,
        weekOverWeekChangePercent,
        savingsGoalsCount: goals.length,
        budgetLimit: budget?.totalLimit ?? null,
        observations,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
