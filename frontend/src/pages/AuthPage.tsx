import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, ThemeToggle } from '../components/UI';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register' | 'verify'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register, verifyEmail, resendCode, googleOAuthConfigured } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'verify') {
        const user = await verifyEmail(email, otpCode.trim());
        showToast(`Email verified! Welcome, ${user.displayName}!`, 'success');
        navigate(user.onboardingCompleted ? '/dashboard' : '/onboarding');
      } else if (mode === 'login') {
        const user = await login(email, password);
        showToast(`Welcome, ${user.displayName}!`, 'success');
        navigate(user.onboardingCompleted ? '/dashboard' : '/onboarding');
      } else {
        await register(email, password, displayName);
        showToast('Verification code sent to your email!', 'info');
        setMode('verify');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      if (msg.toLowerCase().includes('verify your email')) {
        setMode('verify');
      }
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const apiBase = import.meta.env.VITE_API_URL || '/api';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="p-4 sm:px-8 flex items-center justify-between">
        <Link to="/" className="font-display text-2xl tracking-wider">
          SPEND<span className="text-[#2563FF]">SMART</span>
        </Link>
        <ThemeToggle />
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <h1 className="font-display text-3xl uppercase mb-1">
            {mode === 'verify'
              ? 'Verify Your Email'
              : mode === 'login'
              ? 'Welcome Back'
              : 'Create Account'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mb-6">
            {mode === 'verify'
              ? `Enter the 6-digit code sent to ${email}.`
              : mode === 'login'
              ? 'Sign in to access your personal SpendSmart dashboard.'
              : 'Start building smarter student financial habits today.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'verify' ? (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="otpCode">
                    6-Digit Verification Code
                  </label>
                  <input
                    id="otpCode"
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm tracking-widest text-center font-semibold focus:outline-none focus:border-[#2563FF]"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Verifying...' : 'Verify & Continue'}
                </Button>
                <button
                  type="button"
                  onClick={async () => {
                    await resendCode(email);
                    showToast('New verification code sent!', 'info');
                  }}
                  className="w-full text-xs text-[#2563FF] hover:underline cursor-pointer"
                >
                  Resend verification code
                </button>
              </>
            ) : (
              <>
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="displayName">
                  Display Name
                </label>
                <input
                  id="displayName"
                  type="text"
                  required
                  minLength={2}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:border-[#2563FF]"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:border-[#2563FF]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:border-[#2563FF]"
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </Button>
              </>
            )}
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border-color)]" />
            <span className="text-xs text-[var(--text-secondary)]">OR</span>
            <div className="h-px flex-1 bg-[var(--border-color)]" />
          </div>

          {googleOAuthConfigured ? (
            <a href={`${apiBase}/auth/google`} className="block">
              <Button variant="secondary" className="w-full" type="button">
                Continue with Google
              </Button>
            </a>
          ) : (
            <div className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
              Google OAuth is not configured on this server yet. Use email & password above, or
              configure <code className="text-[var(--text-primary)]">GOOGLE_CLIENT_ID</code> in{' '}
              <code>backend/.env</code>.
            </div>
          )}

          <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="text-[#2563FF] font-medium hover:underline cursor-pointer"
            >
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </Card>
      </div>
    </div>
  );
}
