import { Router, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AuthRequest, requireAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { categoriseExpense, chatWithAssistant } from '../services/aiService.js';
import { AIConversation } from '../models/AIConversation.js';
import { User } from '../models/User.js';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { SavingsGoal } from '../models/SavingsGoal.js';

const router = Router();
router.use(requireAuth);

const categoriseSchema = z.object({
  description: z.string().min(2).max(200),
  amount: z.number().positive().optional(),
  currency: z.string().optional(),
});

const chatSchema = z.object({
  message: z.string().min(1).max(1000),
});

router.post(
  '/categorise',
  aiLimiter,
  validateBody(categoriseSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { description, amount, currency } = req.body;
      const result = await categoriseExpense(description, amount, currency);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/chat', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const convo = await AIConversation.findOne({ userId: req.userId });
    res.json({ success: true, messages: convo?.messages || [] });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/chat',
  aiLimiter,
  validateBody(chatSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = new mongoose.Types.ObjectId(req.userId);
      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      const month = new Date().toISOString().slice(0, 7);
      const monthStart = new Date(`${month}-01T00:00:00.000Z`);

      const [recentTxs, categoryAgg, budget, goals] = await Promise.all([
        Transaction.find({ userId }).sort({ date: -1 }).limit(15),
        Transaction.aggregate([
          { $match: { userId, date: { $gte: monthStart } } },
          { $group: { _id: '$category', total: { $sum: '$amount' } } },
        ]),
        Budget.findOne({ userId, month }),
        SavingsGoal.find({ userId }).limit(5),
      ]);

      const categoryTotals = categoryAgg.map((c) => ({
        category: c._id as string,
        total: c.total as number,
      }));
      const currentMonthTotalSpent = categoryTotals.reduce((acc, c) => acc + c.total, 0);

      const { reply, source } = await chatWithAssistant(req.body.message, {
        displayName: user.displayName,
        preferredCurrency: user.preferredCurrency,
        monthlyIncomeBudget: user.monthlyIncomeBudget,
        currentMonthTotalSpent,
        recentTransactions: recentTxs.map((t) => ({
          description: t.description,
          amount: t.amount,
          currency: t.currency,
          category: t.category,
          date: t.date.toISOString().slice(0, 10),
          isRecurring: t.isRecurring,
        })),
        categoryTotals,
        activeGoals: goals.map((g) => ({
          title: g.title,
          targetAmount: g.targetAmount,
          currentAmount: g.currentAmount,
          targetDate: g.targetDate.toISOString().slice(0, 10),
        })),
        budgetLimit: budget?.totalLimit,
      });

      const convo = await AIConversation.findOneAndUpdate(
        { userId },
        {
          $push: {
            messages: {
              $each: [
                { role: 'user', content: req.body.message, timestamp: new Date() },
                { role: 'assistant', content: reply, timestamp: new Date(), source },
              ],
            },
          },
        },
        { new: true, upsert: true }
      );

      res.json({
        success: true,
        reply,
        source,
        messages: convo.messages,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/chat', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await AIConversation.findOneAndUpdate(
      { userId: req.userId },
      { messages: [] },
      { upsert: true }
    );
    res.json({ success: true, message: 'Conversation cleared.' });
  } catch (err) {
    next(err);
  }
});

export default router;
