import { Router, Response, NextFunction } from 'express';
import { AuthRequest, requireAuth } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const notifications = await Notification.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .limit(30);
    const unreadCount = notifications.filter((n) => !n.read).length;
    res.json({ success: true, unreadCount, notifications });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { read: true }
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post('/read-all', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await Notification.updateMany({ userId: req.userId, read: false }, { read: true });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
