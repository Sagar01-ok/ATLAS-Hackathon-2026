# SpendSmart — AI Development Log

## Tools & Models Used
- **Antigravity AI Coding Assistant**: Used for architecture planning, full-stack TypeScript implementation, test generation, and documentation.
- **Google Gemini (`@google/genai`, `gemini-2.5-flash`)**: Integrated into the SpendSmart backend for real-time expense categorisation and the SpendSmart AI financial assistant.

## Development & Verification Summary
- All backend and frontend TypeScript code was compiled (`tsc --noEmit` / `vite build`) and verified.
- Automated integration tests were written and executed with Vitest, Supertest, and `mongodb-memory-server` (7/7 backend tests + 1/1 frontend test passing).
- Added 6-digit Email OTP verification via Brevo HTTP API (3-attempt limit) to prevent unverified email registration.
- Configured single-service Render deployment (`https://spendsmart-zwd9.onrender.com`) serving `frontend/dist` from Express.
