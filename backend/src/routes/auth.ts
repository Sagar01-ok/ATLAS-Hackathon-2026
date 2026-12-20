import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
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
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/emailService.js';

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
      const code = crypto.randomInt(100000, 999999).toString();
      const verificationCodeHash = await bcrypt.hash(code, 10);
      const verificationCodeExpires = new Date(Date.now() + 10 * 60 * 1000);

      await User.create({
        email: email.toLowerCase(),
        passwordHash,
        displayName,
        emailVerified: false,
        verificationCodeHash,
        verificationCodeExpires,
        verificationAttempts: 0,
      });

      await sendVerificationEmail(email.toLowerCase(), code);

      res.status(201).json({
        success: true,
        requiresVerification: true,
        email: email.toLowerCase(),
        message: 'Verification code sent to your email.',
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
      if (!user) {
        res.status(401).json({ success: false, message: 'Invalid email or password.' });
        return;
      }

      if (!user.passwordHash) {
        res.status(400).json({
          success: false,
          message:
            'This account uses Google Sign-In. Please click "Continue with Google" to sign in.',
        });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        res.status(401).json({ success: false, message: 'Invalid email or password.' });
        return;
      }

      if (!user.emailVerified) {
        res.status(403).json({
          success: false,
          requiresVerification: true,
          message: 'Please verify your email address before signing in.',
        });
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

router.post(
  '/verify-email',
  authLimiter,
  validateBody(z.object({ email: z.string().email(), code: z.string().length(6) })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, code } = req.body;
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user || !user.verificationCodeHash || !user.verificationCodeExpires) {
        res.status(400).json({ success: false, message: 'Invalid verification request.' });
        return;
      }
      if (user.verificationAttempts >= 3) {
        res.status(429).json({
          success: false,
          message: 'Too many failed attempts. Please request a new verification code.',
        });
        return;
      }
      if (user.verificationCodeExpires < new Date()) {
        res.status(400).json({ success: false, message: 'Verification code expired. Please resend.' });
        return;
      }
      const valid = await bcrypt.compare(code, user.verificationCodeHash);
      if (!valid) {
        user.verificationAttempts += 1;
        if (user.verificationAttempts >= 3) {
          user.verificationCodeHash = undefined;
          user.verificationCodeExpires = undefined;
          await user.save();
          res.status(429).json({
            success: false,
            message: 'Too many failed attempts (3/3). Please request a new verification code.',
          });
          return;
        }
        await user.save();
        res.status(400).json({
          success: false,
          message: `Incorrect verification code. ${3 - user.verificationAttempts} attempt(s) remaining.`,
        });
        return;
      }

      user.emailVerified = true;
      user.verificationCodeHash = undefined;
      user.verificationCodeExpires = undefined;
      user.verificationAttempts = 0;
      await user.save();

      const token = signToken(user._id.toString());
      setAuthCookie(res, token);
      res.json({ success: true, user: sanitizeUser(user) });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/resend-code',
  authLimiter,
  validateBody(z.object({ email: z.string().email() })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await User.findOne({ email: req.body.email.toLowerCase() });
      if (!user || user.emailVerified) {
        res.json({ success: true, message: 'If unverified, a new code has been sent.' });
        return;
      }
      const code = crypto.randomInt(100000, 999999).toString();
      user.verificationCodeHash = await bcrypt.hash(code, 10);
      user.verificationCodeExpires = new Date(Date.now() + 10 * 60 * 1000);
      user.verificationAttempts = 0;
      await user.save();
      await sendVerificationEmail(user.email, code);
      res.json({ success: true, message: 'A new verification code has been sent.' });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/forgot-password',
  authLimiter,
  validateBody(z.object({ email: z.string().email() })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await User.findOne({ email: req.body.email.toLowerCase() });
      if (!user) {
        res.json({
          success: true,
          message: 'If an account with that email exists, a password reset OTP has been sent.',
        });
        return;
      }

      if (user.googleId || !user.passwordHash) {
        res.status(400).json({
          success: false,
          message:
            'This account uses Google Sign-In. Password reset is not available for Google accounts.',
        });
        return;
      }

      const code = crypto.randomInt(100000, 999999).toString();
      user.resetPasswordCodeHash = await bcrypt.hash(code, 10);
      user.resetPasswordCodeExpires = new Date(Date.now() + 10 * 60 * 1000);
      user.resetPasswordAttempts = 0;
      await user.save();

      await sendPasswordResetEmail(user.email, code);
      res.json({ success: true, message: 'Password reset OTP sent to your email.' });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/reset-password',
  authLimiter,
  validateBody(
    z.object({
      email: z.string().email(),
      code: z.string().length(6, 'OTP must be 6 digits'),
      newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    })
  ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, code, newPassword } = req.body;
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        res.status(400).json({ success: false, message: 'Invalid password reset request.' });
        return;
      }

      if (user.googleId || !user.passwordHash) {
        res.status(400).json({
          success: false,
          message:
            'This account uses Google Sign-In. Password reset is not available for Google accounts.',
        });
        return;
      }

      if (!user.resetPasswordCodeHash || !user.resetPasswordCodeExpires) {
        res.status(400).json({ success: false, message: 'No active password reset request. Please request a new OTP.' });
        return;
      }

      if (user.resetPasswordAttempts >= 3) {
        res.status(429).json({
          success: false,
          message: 'Too many failed attempts. Please request a new OTP.',
        });
        return;
      }

      if (user.resetPasswordCodeExpires < new Date()) {
        res.status(400).json({ success: false, message: 'OTP expired. Please request a new one.' });
        return;
      }

      const valid = await bcrypt.compare(code, user.resetPasswordCodeHash);
      if (!valid) {
        user.resetPasswordAttempts += 1;
        if (user.resetPasswordAttempts >= 3) {
          user.resetPasswordCodeHash = undefined;
          user.resetPasswordCodeExpires = undefined;
          await user.save();
          res.status(429).json({
            success: false,
            message: 'Too many failed attempts (3/3). Please request a new OTP.',
          });
          return;
        }
        await user.save();
        res.status(400).json({
          success: false,
          message: `Incorrect OTP. ${3 - user.resetPasswordAttempts} attempt(s) remaining.`,
        });
        return;
      }

      user.passwordHash = await bcrypt.hash(newPassword, 12);
      user.resetPasswordCodeHash = undefined;
      user.resetPasswordCodeExpires = undefined;
      user.resetPasswordAttempts = 0;
      await user.save();

      res.json({ success: true, message: 'Password reset successfully. You can now sign in.' });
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
        emailVerified: true,
      });
    } else if (!user.googleId || !user.emailVerified) {
      user.googleId = user.googleId || payload.sub;
      user.emailVerified = true;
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
