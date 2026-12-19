import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthRequest, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { SUPPORTED_CURRENCIES } from '../services/currencyService.js';
import { evaluateAchievements } from '../services/achievementService.js';

const router = Router();
router.use(requireAuth);

const createGoalSchema = z.object({
  title: z.string().min(1).max(120),
  targetAmount: z.number().positive(),
  currentAmount: z.number().min(0).default(0),
  currency: z.enum(SUPPORTED_CURRENCIES).default('INR'),
  targetDate: z.string(),
  description: z.string().max(300).optional(),
});

const adjustGoalSchema = z.object({
  amount: z.number().positive(),
  type: z.enum(['contribution', 'withdrawal']),
  note: z.string().max(200).optional(),
});

function enrichGoal(goal: InstanceType<typeof SavingsGoal>) {
  const remainingAmount = Math.max(0, goal.targetAmount - goal.currentAmount);
  const progressPercent = Math.min(100, Number(((goal.currentAmount / goal.targetAmount) * 100).toFixed(1)));
  const now = new Date();
  const msRemaining = Math.max(0, goal.targetDate.getTime() - now.getTime());
  const daysRemaining = Math.ceil(msRemaining / (1000 * 60 * 60 * 24));
  const weeksRemaining = Math.max(1, Math.ceil(daysRemaining / 7));
  const suggestedWeeklyContribution =
    remainingAmount > 0 ? Number((remainingAmount / weeksRemaining).toFixed(2)) : 0;

  return {
    ...goal.toObject(),
    remainingAmount,
    progressPercent,
    daysRemaining,
    suggestedWeeklyContribution,
  };
}

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const goals = await SavingsGoal.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json({ success: true, goals: goals.map(enrichGoal) });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  validateBody(createGoalSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const goal = await SavingsGoal.create({
        ...req.body,
        userId: req.userId,
        targetDate: new Date(req.body.targetDate),
      });

      evaluateAchievements(req.userId!).catch((e) => console.error('[Achievement]', e));
      res.status(201).json({ success: true, goal: enrichGoal(goal) });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/:id/adjust',
  validateBody(adjustGoalSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const goal = await SavingsGoal.findOne({ _id: req.params.id, userId: req.userId });
      if (!goal) {
        res.status(404).json({ success: false, message: 'Savings goal not found.' });
        return;
      }

      const { amount, type, note } = req.body;
      if (type === 'withdrawal' && amount > goal.currentAmount) {
        res.status(400).json({
          success: false,
          message: 'Withdrawal amount cannot exceed current saved amount.',
        });
        return;
      }

      goal.currentAmount =
        type === 'contribution' ? goal.currentAmount + amount : goal.currentAmount - amount;
      goal.history.push({ amount, type, note, date: new Date() });
      await goal.save();

      evaluateAchievements(req.userId!).catch((e) => console.error('[Achievement]', e));
      res.json({ success: true, goal: enrichGoal(goal) });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const goal = await SavingsGoal.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!goal) {
      res.status(404).json({ success: false, message: 'Savings goal not found.' });
      return;
    }
    res.json({ success: true, message: 'Savings goal deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
