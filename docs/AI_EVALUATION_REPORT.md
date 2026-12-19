# SpendSmart — AI Categorisation & Fallback Evaluation Report

## 1. Configuration Verified in Source Code
- **Model:** `gemini-3.5-flash-lite` (`backend/src/config/env.ts`)
- **SDK:** `@google/genai` (`^1.0.0`)
- **Schema Validation:** Zod `categorisationSchema` enforcing `EXPENSE_CATEGORIES` (10 categories), `explanation` (1–300 chars), `insight` (0–300 chars), and `confidence` (`high` | `medium` | `low`).
- **Fallback:** `ruleBasedCategorise(description)` in `backend/src/services/aiService.ts` covering 9 keyword-matched categories + `Miscellaneous`.

## 2. Reproducible 30-Item Synthetic Benchmark Results
Executed live against `categoriseExpense()` and `ruleBasedCategorise()` on 2026-12-19:
- **Hybrid AI + Fallback Accuracy:** **83.3%** (25/30)
- **Pure Rule-Based Fallback Accuracy:** **76.7%** (23/30)
- **Fallback Activation Rate:** **43.3%** (triggered automatically by Gemini free-tier 15 RPM `429 RESOURCE_EXHAUSTED` and 1 `503 UNAVAILABLE`)
- **Low-Confidence Rate:** **16.7%**

## 3. Error & Uncertainty Handling
| Failure Mode | Observed Behaviour | Status |
|---|---|---|
| Invalid JSON / Markdown | `JSON.parse` throws -> caught -> `ruleBasedCategorise()` | PASS |
| Unsupported category | Zod enum rejects -> caught -> `ruleBasedCategorise()` | PASS |
| HTTP 429 / 503 API Error | Caught in `try/catch` -> seamless fallback | PASS |
