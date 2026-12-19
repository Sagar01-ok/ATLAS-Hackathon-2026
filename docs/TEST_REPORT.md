# SpendSmart — Test Report

## 1. Tests Executed
- **Backend TypeScript Check**: `npm.cmd --prefix backend run typecheck` — **PASSED** (0 errors)
- **Backend Integration Suite**: `npm.cmd --prefix backend test` (Vitest + Supertest + `mongodb-memory-server`) — **7/7 PASSED**
  - Health check (`GET /api/health`)
  - User registration, 6-digit Email OTP verification, unverified login block (`403`), & protected route enforcement (`401`)
  - Transaction creation, listing, and cross-user isolation
  - AI expense categorisation (Gemini / rule-based fallback)
  - Monthly budget upsert, `monthlyIncomeBudget` fallback, & spending calculation
  - Savings goal creation, contribution, and over-withdrawal validation
  - Multi-currency conversion with source & timestamp
- **Frontend Production Build**: `npm.cmd --prefix frontend run build` — **PASSED**
- **Frontend Component Suite**: `npm.cmd --prefix frontend test` (Vitest + React Testing Library) — **1/1 PASSED**

## 2. Bugs Discovered & Fixed
1. `frontend/src/vite-env.d.ts` was missing Vite client type definitions (`import.meta.env`), causing `tsc -b` to fail. Fixed by adding `/// <reference types="vite/client" />`.
2. `ThemeContext.tsx` called `localStorage.getItem` without guarding for Node/jsdom environments where `localStorage` may be undefined. Fixed by adding `typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function'`.

## 3. Known Limitations
- Live MongoDB Atlas, Google OAuth, and Gemini API calls require valid credentials in `backend/.env`.
- Browser E2E screenshots were not captured in this headless run; local dev server can be started with `npm run dev:backend` and `npm run dev:frontend` to capture screenshots.
