import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthRequest, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { EXPENSE_CATEGORIES, Transaction } from '../models/Transaction.js';
import { SUPPORTED_CURRENCIES } from '../services/currencyService.js';
import { evaluateAchievements } from '../services/achievementService.js';
import { Budget } from '../models/Budget.js';
import { Notification } from '../models/Notification.js';
import mongoose from 'mongoose';

const router = Router();
router.use(requireAuth);

const transactionSchema = z.object({
  description: z.string().min(1).max(200),
  amount: z.number().positive(),
  currency: z.enum(SUPPORTED_CURRENCIES).default('INR'),
  category: z.enum(EXPENSE_CATEGORIES).default('Miscellaneous'),
  date: z.string().optional(),
  notes: z.string().max(500).optional(),
  isRecurring: z.boolean().optional().default(false),
  aiSuggested: z.boolean().optional().default(false),
  aiConfidence: z.enum(['high', 'medium', 'low']).optional(),
  aiExplanation: z.string().max(300).optional(),
});

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const {
      search,
      category,
      startDate,
      endDate,
      sortBy = 'date',
      sortOrder = 'desc',
      limit = '100',
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = { userId: req.userId };

    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search) {
      filter.description = { $regex: search.trim(), $options: 'i' };
    }
    if (startDate || endDate) {
      const dateFilter: Record<string, Date> = {};
      if (startDate) dateFilter.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.$lte = end;
      }
      filter.date = dateFilter;
    }

    const sortField = sortBy === 'amount' ? 'amount' : 'date';
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    const transactions = await Transaction.find(filter)
      .sort({ [sortField]: sortDir, createdAt: -1 })
      .limit(Math.min(Number(limit) || 100, 500));

    res.json({ success: true, transactions });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  validateBody(transactionSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const tx = await Transaction.create({
        ...req.body,
        userId: req.userId,
        date: req.body.date ? new Date(req.body.date) : new Date(),
      });

      // Evaluate achievements & budget alerts asynchronously
      evaluateAchievements(req.userId!).catch((e) => console.error('[Achievement]', e));
      checkBudgetThreshold(req.userId!, tx.date).catch((e) => console.error('[BudgetAlert]', e));

      res.status(201).json({ success: true, transaction: tx });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  validateBody(transactionSchema.partial()),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const tx = await Transaction.findOneAndUpdate(
        { _id: req.params.id, userId: req.userId },
        {
          ...req.body,
          ...(req.body.date ? { date: new Date(req.body.date) } : {}),
        },
        { new: true }
      );

      if (!tx) {
        res.status(404).json({ success: false, message: 'Transaction not found.' });
        return;
      }

      res.json({ success: true, transaction: tx });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const tx = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!tx) {
      res.status(404).json({ success: false, message: 'Transaction not found.' });
      return;
    }
    res.json({ success: true, message: 'Transaction deleted.' });
  } catch (err) {
    next(err);
  }
});

async function checkBudgetThreshold(userIdStr: string, txDate: Date): Promise<void> {
  const month = txDate.toISOString().slice(0, 7);
  const userId = new mongoose.Types.ObjectId(userIdStr);
  const budget = await Budget.findOne({ userId, month });
  if (!budget || budget.totalLimit <= 0) return;

  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);

  const agg = await Transaction.aggregate([
    { $match: { userId, date: { $gte: start, $lt: end } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  const spent = agg[0]?.total || 0;
  const pct = (spent / budget.totalLimit) * 100;
  if (pct >= budget.alertThresholdPercent) {
    await Notification.create({
      userId,
      type: 'budget_alert',
      title: `Budget Alert (${month})`,
      message: `You have used ${pct.toFixed(0)}% of your ${month} budget (${spent.toFixed(0)} / ${budget.totalLimit}).`,
    });
  }
}

export default router;
