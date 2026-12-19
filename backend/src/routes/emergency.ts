import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthRequest, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { EmergencyPlan } from '../models/EmergencyPlan.js';
import { SUPPORTED_CURRENCIES } from '../services/currencyService.js';

const router = Router();
router.use(requireAuth);

const planSchema = z.object({
  targetAmount: z.number().min(0),
  currentAmount: z.number().min(0),
  currency: z.enum(SUPPORTED_CURRENCIES).default('INR'),
  monthlyContributionPlan: z.number().min(0).default(500),
});

const unexpectedSchema = z.object({
  description: z.string().min(1).max(200),
  amount: z.number().positive(),
  notes: z.string().max(300).optional(),
  deductFromFund: z.boolean().optional().default(true),
});

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    let plan = await EmergencyPlan.findOne({ userId: req.userId });
    if (!plan) {
      plan = await EmergencyPlan.create({ userId: req.userId });
    }
    res.json({ success: true, plan });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/',
  validateBody(planSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const plan = await EmergencyPlan.findOneAndUpdate(
        { userId: req.userId },
        req.body,
        { new: true, upsert: true }
      );
      res.json({ success: true, plan });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/unexpected',
  validateBody(unexpectedSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      let plan = await EmergencyPlan.findOne({ userId: req.userId });
      if (!plan) {
        plan = await EmergencyPlan.create({ userId: req.userId });
      }

      const { description, amount, notes, deductFromFund } = req.body;
      plan.unexpectedExpenses.unshift({
        description,
        amount,
        notes,
        date: new Date(),
      });

      if (deductFromFund) {
        plan.currentAmount = Math.max(0, plan.currentAmount - amount);
      }

      await plan.save();
      res.status(201).json({ success: true, plan });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
