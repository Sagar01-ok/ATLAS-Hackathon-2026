import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthRequest, clearAuthCookie, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { AIConversation } from '../models/AIConversation.js';
import { Notification } from '../models/Notification.js';
import { Achievement } from '../models/Achievement.js';
import { EmergencyPlan } from '../models/EmergencyPlan.js';
import { sanitizeUser } from './auth.js';
import { SUPPORTED_CURRENCIES } from '../services/currencyService.js';

const router = Router();
router.use(requireAuth);

const profileSchema = z.object({
  displayName: z.string().min(2).max(60).optional(),
  preferredCurrency: z.enum(SUPPORTED_CURRENCIES).optional(),
  monthlyIncomeBudget: z.number().min(0).optional(),
  budgetPeriod: z.enum(['monthly', 'weekly']).optional(),
  financialGoals: z.array(z.string().max(100)).max(10).optional(),
  onboardingCompleted: z.boolean().optional(),
  reminderPreferences: z
    .object({
      weeklyReportEnabled: z.boolean().optional(),
      budgetAlertsEnabled: z.boolean().optional(),
      browserNotificationsEnabled: z.boolean().optional(),
    })
    .optional(),
});

router.put(
  '/profile',
  validateBody(profileSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.userId);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      const {
        displayName,
        preferredCurrency,
        monthlyIncomeBudget,
        budgetPeriod,
        financialGoals,
        onboardingCompleted,
        reminderPreferences,
      } = req.body;

      if (displayName !== undefined) user.displayName = displayName;
      if (preferredCurrency !== undefined) user.preferredCurrency = preferredCurrency;
      if (monthlyIncomeBudget !== undefined) user.monthlyIncomeBudget = monthlyIncomeBudget;
      if (budgetPeriod !== undefined) user.budgetPeriod = budgetPeriod;
      if (financialGoals !== undefined) user.financialGoals = financialGoals;
      if (onboardingCompleted !== undefined) user.onboardingCompleted = onboardingCompleted;
      if (reminderPreferences !== undefined) {
        user.reminderPreferences = {
          ...user.reminderPreferences,
          ...reminderPreferences,
        };
      }

      await user.save();
      res.json({ success: true, user: sanitizeUser(user) });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/account', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId;
    await Promise.all([
      Transaction.deleteMany({ userId }),
      Budget.deleteMany({ userId }),
      SavingsGoal.deleteMany({ userId }),
      AIConversation.deleteMany({ userId }),
      Notification.deleteMany({ userId }),
      Achievement.deleteMany({ userId }),
      EmergencyPlan.deleteMany({ userId }),
      User.findByIdAndDelete(userId),
    ]);

    clearAuthCookie(res);
    res.json({ success: true, message: 'Account and all associated data permanently deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
