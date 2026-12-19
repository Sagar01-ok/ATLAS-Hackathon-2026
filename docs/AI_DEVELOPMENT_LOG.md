# SpendSmart — AI Development Log

## Tools & Models Used
- **Antigravity AI Coding Assistant**: Used for architecture planning, full-stack TypeScript implementation, test generation, and documentation.
- **Google Gemini (`@google/genai`, `gemini-2.5-flash`)**: Integrated into the SpendSmart backend for real-time expense categorisation and the SpendSmart AI financial assistant.

## Development & Verification Summary
- All backend and frontend TypeScript code was compiled (`tsc --noEmit` / `vite build`) and verified.
- Automated integration tests were written and executed with Vitest, Supertest, and `mongodb-memory-server`.
- A `localStorage` SSR/jsdom guard was added to `ThemeContext.tsx` after the initial frontend test run surfaced a jsdom environment issue.
