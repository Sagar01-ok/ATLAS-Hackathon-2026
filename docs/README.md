# SpendSmart — Make Every Rupee Count

**ATLAS Hackathon 2026 | EC1 – Economics: Student Budget Coach**

- **Live Deployment**: https://spendsmart-zwd9.onrender.com
- **GitHub Repository**: https://github.com/Sagar01-ok/ATLAS-Hackathon-2026

SpendSmart is an AI-powered student personal finance and budgeting platform designed to help school and college students understand where their money goes, control small recurring expenses, and build lasting savings habits.

## Problem Statement (EC1 – Student Budget Coach)
Students overspend on small, recurring expenses and often lack savings habits. SpendSmart addresses this directly through:
1. **AI Expense Categorisation** (Google Gemini + transparent rule-based fallback)
2. **Savings Goals** with suggested weekly contributions
3. **Weekly Spending Reports & In-App Reminders**

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend**: Node.js, Express, TypeScript, Mongoose, Zod, Helmet, Rate Limiting
- **Database**: MongoDB Atlas
- **AI**: Official Google Gemini SDK (`@google/genai`, `gemini-3.5-flash-lite`)
- **Currency**: Frankfurter API (European Central Bank reference rates)
- **Testing**: Vitest, Supertest, `mongodb-memory-server`, React Testing Library

## Local Development
1. Install dependencies:
   ```bash
   npm run install:all
   ```
2. Configure `backend/.env` (copy from `backend/.env.example`) and `frontend/.env` (copy from `frontend/.env.example`).
3. Start backend & frontend:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```

## Testing & Build
```bash
npm test
npm run build
```

## Known Limitations
- Weekly reminders are delivered in-app; background cron emails are not sent (no Gmail access is requested).
- Exchange rates use daily ECB reference rates via Frankfurter, not live trading quotes.

## Screenshots
Genuine screenshots of the live application are available in `SpendSmart Screenshots/` (`Hero Section/`, `Login/`, and `Dashboard/`).
