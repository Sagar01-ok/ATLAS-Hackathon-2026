import { env } from '../config/env.js';

export function isBrevoConfigured(): boolean {
  return Boolean(env.BREVO_API_KEY && !env.BREVO_API_KEY.startsWith('your-'));
}

export async function sendVerificationEmail(to: string, code: string): Promise<boolean> {
  if (!isBrevoConfigured()) {
    console.warn(`[Email] BREVO_API_KEY not configured. Verification code for ${to}: ${code}`);
    return false;
  }

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': env.BREVO_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'SpendSmart', email: env.EMAIL_FROM },
      to: [{ email: to }],
      subject: 'Your SpendSmart Verification Code',
      htmlContent: `
        <div style="font-family: Inter, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #2563FF; margin-bottom: 8px;">SpendSmart</h2>
          <p>Use this 6-digit code to verify your email address:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; padding: 16px; background: #f4f4f5; border-radius: 12px; text-align: center; margin: 16px 0;">
            ${code}
          </div>
          <p style="color: #52525b; font-size: 13px;">This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('[Email] Brevo API error:', res.status, errText);
    return false;
  }
  return true;
}
