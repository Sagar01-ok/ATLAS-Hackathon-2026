import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { User } from '../models/User.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signToken,
  AuthRequest,
} from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { env, isGeminiConfigured, isGoogleOAuthConfigured } from '../config/env.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  displayName: z.string().min(2).max(60),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.get('/status', (_req: Request, res: Response) => {
  res.json({
    success: true,
    googleOAuthConfigured: isGoogleOAuthConfigured(),
    geminiConfigured: isGeminiConfigured(),
  });
});

router.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, displayName } = req.body;
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        res.status(409).json({ success: false, message: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const user = await User.create({
        email: email.toLowerCase(),
        passwordHash,
        displayName,
      });

      const token = signToken(user._id.toString());
      setAuthCookie(res, token);

      res.status(201).json({
        success: true,
        user: sanitizeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user || !user.passwordHash) {
        res.status(401).json({ success: false, message: 'Invalid email or password.' });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        res.status(401).json({ success: false, message: 'Invalid email or password.' });
        return;
      }

      const token = signToken(user._id.toString());
      setAuthCookie(res, token);

      res.json({
        success: true,
        user: sanitizeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/logout', (_req: Request, res: Response) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out successfully.' });
});

router.get('/me', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }
    res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/google', (_req: Request, res: Response) => {
  if (!isGoogleOAuthConfigured()) {
    res.status(503).json({
      success: false,
      message:
        'Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env.',
    });
    return;
  }

  const client = new OAuth2Client(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_REDIRECT_URI
  );

  // Identity scopes ONLY — never request Gmail or Gemini scopes
  const url = client.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account',
  });

  res.redirect(url);
});

router.get('/google/callback', async (req: Request, res: Response) => {
  if (!isGoogleOAuthConfigured()) {
    res.redirect(`${env.FRONTEND_URL}/auth?error=google_not_configured`);
    return;
  }

  const code = req.query.code as string | undefined;
  if (!code) {
    res.redirect(`${env.FRONTEND_URL}/auth?error=google_auth_failed`);
    return;
  }

  try {
    const client = new OAuth2Client(
      env.GOOGLE_CLIENT_ID,
      env.GOOGLE_CLIENT_SECRET,
      env.GOOGLE_REDIRECT_URI
    );
    const { tokens } = await client.getToken(code);
    if (!tokens.id_token) {
      res.redirect(`${env.FRONTEND_URL}/auth?error=google_token_missing`);
      return;
    }

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload?.email) {
      res.redirect(`${env.FRONTEND_URL}/auth?error=google_email_missing`);
      return;
    }

    let user = await User.findOne({ email: payload.email.toLowerCase() });
    if (!user) {
      user = await User.create({
        email: payload.email.toLowerCase(),
        googleId: payload.sub,
        displayName: payload.name || payload.email.split('@')[0],
      });
    } else if (!user.googleId) {
      user.googleId = payload.sub;
      await user.save();
    }

    const token = signToken(user._id.toString());
    setAuthCookie(res, token);

    const redirectPath = user.onboardingCompleted ? '/dashboard' : '/onboarding';
    res.redirect(`${env.FRONTEND_URL}${redirectPath}`);
  } catch {
    res.redirect(`${env.FRONTEND_URL}/auth?error=google_auth_failed`);
  }
});

export function sanitizeUser(user: InstanceType<typeof User>) {
  return {
    id: user._id.toString(),
    email: user.email,
    displayName: user.displayName,
    preferredCurrency: user.preferredCurrency,
    monthlyIncomeBudget: user.monthlyIncomeBudget,
    budgetPeriod: user.budgetPeriod,
    financialGoals: user.financialGoals,
    onboardingCompleted: user.onboardingCompleted,
    reminderPreferences: user.reminderPreferences,
    createdAt: user.createdAt,
  };
}

export default router;
