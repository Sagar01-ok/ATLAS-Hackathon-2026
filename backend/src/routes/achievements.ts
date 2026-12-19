import { Router, Response, NextFunction } from 'express';
import { AuthRequest, requireAuth } from '../middleware/auth.js';
import { Achievement } from '../models/Achievement.js';
import { ACHIEVEMENT_DEFINITIONS } from '../services/achievementService.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const unlocked = await Achievement.find({ userId: req.userId });
    const unlockedMap = new Map(unlocked.map((a) => [a.code, a.unlockedAt]));

    const achievements = ACHIEVEMENT_DEFINITIONS.map((def) => ({
      ...def,
      unlocked: unlockedMap.has(def.code),
      unlockedAt: unlockedMap.get(def.code) || null,
    }));

    res.json({
      success: true,
      unlockedCount: unlocked.length,
      totalCount: ACHIEVEMENT_DEFINITIONS.length,
      achievements,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
