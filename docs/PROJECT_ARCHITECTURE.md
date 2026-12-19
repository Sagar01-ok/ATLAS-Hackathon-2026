# SpendSmart — Project Architecture

## 1. System Overview
SpendSmart uses a decoupled client-server architecture:
- **Frontend (`frontend/`)**: Single-page React application served via Vite (or Render Static Site in production).
- **Backend (`backend/`)**: Express REST API with JWT `httpOnly` cookie authentication and strict per-user MongoDB query isolation.

## 2. Authentication & Security
- **Email/Password**: Hashed with `bcryptjs` (12 rounds), session stored in `httpOnly` `spendsmart_token` cookie.
- **Google OAuth 2.0**: Uses `openid`, `email`, and `profile` scopes only. Never requests Gmail or Gemini scopes.
- **API Security**: `helmet`, CORS restricted to `FRONTEND_URL`, `express-rate-limit` on `/api`, `/api/auth`, and `/api/ai`, Zod request validation, and centralised error handling.

## 3. Gemini AI Integration
- **Expense Categorisation (`POST /api/ai/categorise`)**: Sends expense description to `gemini-2.5-flash` requesting structured JSON (`category`, `explanation`, `insight`, `confidence`). Validates output with Zod. Falls back to keyword-based categorisation if `GEMINI_API_KEY` is missing or unavailable.
- **SpendSmart AI Assistant (`POST /api/ai/chat`)**: Injects the authenticated user's actual monthly spending, recent transactions, budget limit, and active savings goals as context.

## 4. Currency Integration
- Uses `https://api.frankfurter.app/latest?from=EUR&to=INR,USD,GBP,JPY,CAD,AUD` with a 6-hour in-memory cache, transparent source/date attribution, and static fallback if unreachable.
