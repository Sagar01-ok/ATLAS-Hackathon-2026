import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';

let mongoServer: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 30000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('SpendSmart Backend API', () => {
  let cookieA = '';
  let cookieB = '';
  let txIdA = '';
  let goalIdA = '';

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('registers two users and enforces protected routes', async () => {
    const unauth = await request(app).get('/api/transactions');
    expect(unauth.status).toBe(401);

    const regA = await request(app).post('/api/auth/register').send({
      email: 'alice@college.edu',
      password: 'password123',
      displayName: 'Alice',
    });
    expect(regA.status).toBe(201);
    expect(regA.body.requiresVerification).toBe(true);

    // Unverified login is blocked
    const unverifiedLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@college.edu',
      password: 'password123',
    });
    expect(unverifiedLogin.status).toBe(403);

    // Set a known OTP for Alice and verify via /api/auth/verify-email
    await User.updateOne(
      { email: 'alice@college.edu' },
      {
        verificationCodeHash: await bcrypt.hash('123456', 10),
        verificationCodeExpires: new Date(Date.now() + 600000),
        verificationAttempts: 0,
      }
    );
    const verifyA = await request(app).post('/api/auth/verify-email').send({
      email: 'alice@college.edu',
      code: '123456',
    });
    expect(verifyA.status).toBe(200);
    cookieA = verifyA.headers['set-cookie'][0];

    const regB = await request(app).post('/api/auth/register').send({
      email: 'bob@college.edu',
      password: 'password123',
      displayName: 'Bob',
    });
    expect(regB.status).toBe(201);
    await User.updateOne({ email: 'bob@college.edu' }, { emailVerified: true });
    const loginB = await request(app).post('/api/auth/login').send({
      email: 'bob@college.edu',
      password: 'password123',
    });
    expect(loginB.status).toBe(200);
    cookieB = loginB.headers['set-cookie'][0];
  });

  it('creates, lists, and isolates transactions per user', async () => {
    const createRes = await request(app)
      .post('/api/transactions')
      .set('Cookie', cookieA)
      .send({
        description: 'Bought lunch at college canteen',
        amount: 120,
        currency: 'INR',
        category: 'Food',
      });
    expect(createRes.status).toBe(201);
    txIdA = createRes.body.transaction._id;

    // Bob cannot see Alice's transaction
    const listB = await request(app).get('/api/transactions').set('Cookie', cookieB);
    expect(listB.status).toBe(200);
    expect(listB.body.transactions).toHaveLength(0);

    // Bob cannot delete Alice's transaction
    const delB = await request(app)
      .delete(`/api/transactions/${txIdA}`)
      .set('Cookie', cookieB);
    expect(delB.status).toBe(404);
  });

  it('categorises expenses using AI or transparent fallback', async () => {
    const res = await request(app)
      .post('/api/ai/categorise')
      .set('Cookie', cookieA)
      .send({ description: 'Bought lunch and a cold drink at college' });
    expect(res.status).toBe(200);
    expect(res.body.category).toBe('Food');
    expect(['gemini', 'fallback']).toContain(res.body.source);
  });

  it('manages budgets and calculates spending', async () => {
    const month = new Date().toISOString().slice(0, 7);
    const putRes = await request(app)
      .put('/api/budgets')
      .set('Cookie', cookieA)
      .send({ month, totalLimit: 5000, alertThresholdPercent: 80, categoryLimits: [] });
    expect(putRes.status).toBe(200);

    const getRes = await request(app).get(`/api/budgets?month=${month}`).set('Cookie', cookieA);
    expect(getRes.status).toBe(200);
    expect(getRes.body.summary.totalSpent).toBe(120);
    expect(getRes.body.summary.remaining).toBe(4880);
  });

  it('creates savings goals and validates withdrawals', async () => {
    const createRes = await request(app)
      .post('/api/goals')
      .set('Cookie', cookieA)
      .send({
        title: 'New Headphones',
        targetAmount: 2000,
        currency: 'INR',
        targetDate: new Date(Date.now() + 30 * 86400000).toISOString(),
      });
    expect(createRes.status).toBe(201);
    goalIdA = createRes.body.goal._id;

    const contribRes = await request(app)
      .post(`/api/goals/${goalIdA}/adjust`)
      .set('Cookie', cookieA)
      .send({ amount: 500, type: 'contribution' });
    expect(contribRes.status).toBe(200);
    expect(contribRes.body.goal.currentAmount).toBe(500);

    const overWithdraw = await request(app)
      .post(`/api/goals/${goalIdA}/adjust`)
      .set('Cookie', cookieA)
      .send({ amount: 1000, type: 'withdrawal' });
    expect(overWithdraw.status).toBe(400);
  });

  it('converts currencies with source and timestamp', async () => {
    const res = await request(app).get('/api/currency/convert?amount=10&from=USD&to=INR');
    expect(res.status).toBe(200);
    expect(res.body.convertedAmount).toBeGreaterThan(0);
    expect(res.body.source).toBeTruthy();
    expect(res.body.timestamp).toBeTruthy();
  });

  it('supports forgot-password OTP reset for email users and blocks Google Sign-In users', async () => {
    await User.create({
      email: 'googleuser@college.edu',
      googleId: 'google-oauth-123',
      displayName: 'Google User',
      emailVerified: true,
    });

    const googleForgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'googleuser@college.edu' });
    expect(googleForgotRes.status).toBe(400);
    expect(googleForgotRes.body.message).toContain('Google Sign-In');

    const googleResetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({
        email: 'googleuser@college.edu',
        code: '123456',
        newPassword: 'NewPassword123',
      });
    expect(googleResetRes.status).toBe(400);
    expect(googleResetRes.body.message).toContain('Google Sign-In');

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'alice@college.edu' });
    expect(forgotRes.status).toBe(200);

    const alice = await User.findOne({ email: 'alice@college.edu' });
    expect(alice?.resetPasswordCodeHash).toBeTruthy();
    const bcrypt = await import('bcryptjs');
    const otp = '654321';
    alice!.resetPasswordCodeHash = await bcrypt.default.hash(otp, 10);
    await alice!.save();

    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({
        email: 'alice@college.edu',
        code: otp,
        newPassword: 'NewPassword123',
      });
    expect(resetRes.status).toBe(200);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@college.edu', password: 'NewPassword123' });
    expect(loginRes.status).toBe(200);
  });
});
