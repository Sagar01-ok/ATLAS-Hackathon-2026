# SpendSmart — Development Plan
**ATLAS Hackathon 2026 | EC1 – Economics: Student Budget Coach**

## 1. Overview
SpendSmart is a full-stack, AI-powered student personal finance and budgeting web application ("Make every rupee count.") built with React, TypeScript, Vite, Tailwind CSS, Node.js, Express, MongoDB Atlas (Mongoose), and Google Gemini API.

## 2. Milestones & Stages

### Stage 1: Inspection (Completed)
- Verified empty workspace at `E:\ATLAS Hackathon 2026`.
- Verified Node.js `v26.14.0`, npm `11.21.3` (via `npm.cmd`), Python `3.15.2`.

### Stage 2: Planning (Current)
- `DEVELOPMENT_PLAN.md`
- `ARCHITECTURE.md`
- `FEATURE_CHECKLIST.md`

### Stage 3: Foundation
- Monorepo structure: `backend/` and `frontend/` with root `package.json` scripts.
- Backend: Express + TypeScript, Mongoose, Zod validation, Helmet, CORS, rate limiting, centralised error handling, health-check endpoint (`/api/health`).
- Authentication: Email/password (bcryptjs + JWT in `httpOnly` cookie), Google OAuth 2.0 (identity only, no Gmail scopes), protected routes, onboarding & account deletion.
- Frontend: Vite + React + TypeScript + Tailwind CSS, design tokens (`#080808`, `#FFFFFF`, `#2563FF`, Anton + Inter), dark/light theme switcher, routing, auth context.

### Stage 4: Core Product
- Expense Management: CRUD, search, filter by date/category, sort by amount/date, multi-currency storage.
- AI Expense Categorisation: Gemini structured JSON output + transparent rule-based fallback.
- Smart Monthly Budget Planner: Total & category-specific limits, spending vs limits, threshold alerts.
- Savings Goals: Multiple goals, contributions/withdrawals, timeline & suggested regular contribution.
- Weekly Spending Reports: Weekly summary, comparison with previous week, in-app weekly reminder system.
- Spending Pattern Analysis: Daily/weekly/monthly trends, category distribution, recurring expense detection.

### Stage 5: Advanced Features
- SpendSmart AI Financial Assistant: Context-aware Gemini chat using authenticated user's real DB records, suggested questions, chat history.
- Gamification: Achievements & badges (First Expense, First Budget, Seven-Day Tracker, Savings Starter, Budget Guardian, Goal Achiever, Consistency Champion).
- Multi-Currency Support: INR, USD, EUR, GBP, AED, JPY, CAD, AUD with Frankfurter (ECB reference rates), caching, source/timestamp display, and fallback.
- Emergency Expense Planning: Emergency fund target, unexpected expense tracking, rebuild plan.

### Stage 6: Polish
- Public Landing Page: Hero ("Your money deserves a smarter plan."), problem-to-solution explanation, features, AI, privacy, social impact, CTA, footer.
- Mobile-first responsive layouts, accessible semantic HTML, keyboard navigation, empty/loading/error states.

### Stage 7: Testing & QA
- Backend unit & integration tests (Vitest + Supertest + mongodb-memory-server or mocked/test DB).
- Frontend component tests (Vitest + React Testing Library).
- TypeScript checks (`tsc --noEmit`), production builds, and Playwright E2E verification.

### Stage 8: Documentation & Deliverables
- `docs/README.md`, `docs/PROJECT_ARCHITECTURE.md`, `docs/HACKATHON_REPORT.md`, `docs/AI_DEVELOPMENT_LOG.md`, `docs/PITCH_SCRIPT.md`, `docs/TEST_REPORT.md`
- `docs/SpendSmart_Presentation.pptx`
- `docs/PROBLEM_STATEMENT_AND_SOLUTION.pdf`
- `docs/screenshots/` (genuine screenshots of the running app)

### Stage 9: Deployment Preparation
- `render.yaml` and production build/start scripts.
- Environment variable templates (`.env.example`) without secrets.

## 3. Technical Risks & Missing Credentials
- **MongoDB Atlas URI (`MONGODB_URI`)**: Required for persistent cloud DB; local development can use local MongoDB or `mongodb-memory-server` for tests.
- **Google Gemini API Key (`GEMINI_API_KEY`)**: Required for live AI categorisation and SpendSmart AI chat. Transparent rule-based fallback is implemented when key is absent.
- **Google OAuth (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`)**: Required for Google Sign-In. Clear configuration error/setup guide shown if not configured.
