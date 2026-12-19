import { Router, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AuthRequest, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { Budget } from '../models/Budget.js';
import { User } from '../models/User.js';
import { EXPENSE_CATEGORIES, Transaction } from '../models/Transaction.js';
import { evaluateAchievements } from '../services/achievementService.js';

const router = Router();
router.use(requireAuth);

const budgetSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM'),
  totalLimit: z.number().min(0),
  alertThresholdPercent: z.number().min(10).max(100).default(80),
  categoryLimits: z
    .array(
      z.object({
        category: z.enum(EXPENSE_CATEGORIES),
        limit: z.number().min(0),
      })
    )
    .default([]),
});

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const month = (req.query.month as string) || new Date().toISOString().slice(0, 7);
    const userId = new mongoose.Types.ObjectId(req.userId);

    const [budget, user] = await Promise.all([
      Budget.findOne({ userId, month }),
      User.findById(userId).select('monthlyIncomeBudget'),
    ]);

    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const categorySpending = await Transaction.aggregate([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', spent: { $sum: '$amount' } } },
    ]);

    const spentByCategory: Record<string, number> = {};
    let totalSpent = 0;
    for (const row of categorySpending) {
      spentByCategory[row._id] = row.spent;
      totalSpent += row.spent;
    }

    const totalLimit = budget?.totalLimit ?? user?.monthlyIncomeBudget ?? 0;
    const remaining = Math.max(0, totalLimit - totalSpent);
    const percentConsumed = totalLimit > 0 ? Math.min(100, (totalSpent / totalLimit) * 100) : 0;

    res.json({
      success: true,
      month,
      budget,
      summary: {
        totalLimit,
        totalSpent,
        remaining,
        percentConsumed: Number(percentConsumed.toFixed(1)),
        spentByCategory,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/',
  validateBody(budgetSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { month, totalLimit, alertThresholdPercent, categoryLimits } = req.body;
      const budget = await Budget.findOneAndUpdate(
        { userId: req.userId, month },
        { totalLimit, alertThresholdPercent, categoryLimits },
        { new: true, upsert: true }
      );

      evaluateAchievements(req.userId!).catch((e) => console.error('[Achievement]', e));

      res.json({ success: true, budget });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
