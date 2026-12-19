# SpendSmart — System Architecture

## 1. High-Level Architecture
SpendSmart follows a clean, decoupled client-server architecture:
- **Frontend (`frontend/`)**: React 19 + TypeScript + Vite + Tailwind CSS + Recharts + Lucide Icons.
- **Backend (`backend/`)**: Node.js + Express + TypeScript + Mongoose + Zod + `@google/genai` (official Google Gemini SDK).
- **Database**: MongoDB Atlas (Mongoose ODM) with strict user-ownership isolation on every query.
- **External Services**:
  - **Google Gemini API**: Expense categorisation (structured JSON) & SpendSmart AI assistant.
  - **Google OAuth 2.0**: Identity authentication only (email + profile).
  - **Frankfurter API (ECB)**: Daily reference exchange rates with in-memory caching and transparent fallback.

## 2. Backend Modules (`backend/src/`)
- `config/`: Environment validation, DB connection, Gemini client, OAuth config.
- `models/`: Mongoose schemas (`User`, `Transaction`, `Budget`, `SavingsGoal`, `AIConversation`, `Notification`, `Achievement`, `EmergencyPlan`).
- `middleware/`: `auth.ts` (JWT httpOnly cookie verification), `errorHandler.ts`, `rateLimiter.ts`, `validate.ts`.
- `services/`: `aiService.ts`, `currencyService.ts`, `analyticsService.ts`, `achievementService.ts`, `reportService.ts`.
- `routes/`: REST endpoints under `/api/*` (`/auth`, `/users`, `/transactions`, `/budgets`, `/goals`, `/analytics`, `/ai`, `/currency`, `/emergency`, `/notifications`, `/achievements`, `/reports`, `/health`).

## 3. Frontend Modules (`frontend/src/`)
- `styles/` & `index.css`: Design tokens (`#080808`, `#FFFFFF`, `#2563FF`), Anton & Inter fonts, dark/light CSS variables.
- `context/`: `AuthContext.tsx`, `ThemeContext.tsx`, `ToastContext.tsx`.
- `services/api.ts`: Typed fetch wrapper with credentials (`include` for httpOnly cookies).
- `components/`: Reusable UI primitives (`Button`, `Card`, `Modal`, `Badge`, `EmptyState`, `LoadingSpinner`), Layout (`DashboardLayout`, `Sidebar`, `MobileNav`).
- `pages/`: `LandingPage`, `AuthPage`, `OnboardingPage`, `OverviewPage`, `TransactionsPage`, `BudgetsPage`, `GoalsPage`, `AnalyticsPage`, `AssistantPage`, `ChallengesPage`, `EmergencyPage`, `SettingsPage`.
