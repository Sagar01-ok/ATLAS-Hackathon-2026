import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { env, isGeminiConfigured } from '../config/env.js';
import { EXPENSE_CATEGORIES, ExpenseCategory } from '../models/Transaction.js';

const categorisationSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES),
  explanation: z.string().min(1).max(300),
  insight: z.string().max(300).optional().default(''),
  confidence: z.enum(['high', 'medium', 'low']),
});

export interface CategorisationResult {
  category: ExpenseCategory;
  explanation: string;
  insight: string;
  confidence: 'high' | 'medium' | 'low';
  source: 'gemini' | 'fallback';
}

const KEYWORD_RULES: Array<{ category: ExpenseCategory; keywords: string[]; explanation: string }> = [
  {
    category: 'Food',
    keywords: ['lunch', 'dinner', 'breakfast', 'coffee', 'tea', 'chai', 'snack', 'pizza', 'burger', 'swiggy', 'zomato', 'canteen', 'mess', 'food', 'drink', 'meal', 'restaurant'],
    explanation: 'Matched food and dining keywords in your description.',
  },
  {
    category: 'Transport',
    keywords: ['uber', 'ola', 'rapido', 'bus', 'metro', 'train', 'auto', 'rickshaw', 'petrol', 'fuel', 'cab', 'commute', 'parking'],
    explanation: 'Matched local transport and commute keywords.',
  },
  {
    category: 'Education',
    keywords: ['book', 'tuition', 'course', 'udemy', 'coursera', 'stationery', 'pen', 'notebook', 'exam', 'fee', 'college', 'print', 'photocopy', 'library'],
    explanation: 'Matched academic or educational expense keywords.',
  },
  {
    category: 'Subscriptions',
    keywords: ['netflix', 'spotify', 'youtube', 'prime', 'subscription', 'icloud', 'chatgpt', 'gym', 'membership', 'plan', 'recharge', 'wifi', 'mobile'],
    explanation: 'Matched recurring subscription or utility plan keywords.',
  },
  {
    category: 'Entertainment',
    keywords: ['movie', 'cinema', 'game', 'concert', 'bowling', 'outing', 'party', 'ticket', 'show'],
    explanation: 'Matched entertainment or leisure keywords.',
  },
  {
    category: 'Shopping',
    keywords: ['amazon', 'flipkart', 'myntra', 'clothes', 'shoes', 'shirt', 'jeans', 'bag', 'electronics', 'gadget', 'mall'],
    explanation: 'Matched retail shopping keywords.',
  },
  {
    category: 'Health',
    keywords: ['medicine', 'pharmacy', 'doctor', 'clinic', 'hospital', 'dental', 'vitamin', 'health', 'checkup'],
    explanation: 'Matched healthcare or pharmacy keywords.',
  },
  {
    category: 'Personal care',
    keywords: ['haircut', 'salon', 'skincare', 'soap', 'shampoo', 'laundry', 'grooming', 'toiletries'],
    explanation: 'Matched personal care or grooming keywords.',
  },
  {
    category: 'Travel',
    keywords: ['flight', 'hotel', 'hostel', 'trip', 'vacation', 'bus ticket', 'irctc', 'makemytrip', 'luggage'],
    explanation: 'Matched travel or accommodation keywords.',
  },
];

export function ruleBasedCategorise(description: string): CategorisationResult {
  const lower = description.toLowerCase();
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return {
        category: rule.category,
        explanation: `${rule.explanation} (Rule-based fallback)`,
        insight: 'Track small frequent purchases in this category to spot patterns.',
        confidence: 'medium',
        source: 'fallback',
      };
    }
  }

  return {
    category: 'Miscellaneous',
    explanation: 'No specific category keywords matched. (Rule-based fallback)',
    insight: 'You can adjust the category manually before saving.',
    confidence: 'low',
    source: 'fallback',
  };
}

export async function categoriseExpense(
  description: string,
  amount?: number,
  currency = 'INR'
): Promise<CategorisationResult> {
  if (!isGeminiConfigured()) {
    return ruleBasedCategorise(description);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const prompt = `You are an expense categorisation engine for SpendSmart, a student budgeting app.
Categorise the following student expense into exactly one of these categories:
${EXPENSE_CATEGORIES.join(', ')}

Expense description: "${description}"
${amount ? `Amount: ${amount} ${currency}` : ''}

Return ONLY valid JSON with this exact structure:
{
  "category": "<one of the allowed categories>",
  "explanation": "<short 1-sentence explanation>",
  "insight": "<optional short 1-sentence student budgeting tip>",
  "confidence": "high" | "medium" | "low"
}`;

    const response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const text = response.text?.trim() || '';
    const parsed = JSON.parse(text);
    const validated = categorisationSchema.parse(parsed);

    return {
      ...validated,
      source: 'gemini',
    };
  } catch (err) {
    console.warn('[AI Categorisation Fallback]', err instanceof Error ? err.message : err);
    return ruleBasedCategorise(description);
  }
}

export interface AssistantUserContext {
  displayName: string;
  preferredCurrency: string;
  monthlyIncomeBudget: number;
  currentMonthTotalSpent: number;
  recentTransactions: Array<{
    description: string;
    amount: number;
    currency: string;
    category: string;
    date: string;
    isRecurring: boolean;
  }>;
  categoryTotals: Array<{ category: string; total: number }>;
  activeGoals: Array<{
    title: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
  }>;
  budgetLimit?: number;
}

export async function chatWithAssistant(
  userMessage: string,
  context: AssistantUserContext
): Promise<{ reply: string; source: 'gemini' | 'fallback' }> {
  if (!isGeminiConfigured()) {
    return {
      reply: buildFallbackAssistantReply(userMessage, context),
      source: 'fallback',
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const systemInstruction = `You are SpendSmart AI, a friendly, practical student budget coach.
Rules:
1. Base all numbers and observations strictly on the provided user financial context. Never invent transactions or claim an action occurred when it did not.
2. Provide educational budgeting guidance only — never investment, lending, tax, or professional financial advice.
3. Keep responses concise, encouraging, and actionable for students.
4. Do not present speculative forecasts as guaranteed outcomes.
5. Use the user's preferred currency (${context.preferredCurrency}).`;

    const contextSummary = JSON.stringify(context, null, 2);
    const prompt = `User Financial Context (from database):
${contextSummary}

Student's Question: "${userMessage}"`;

    const response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.4,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      throw new Error('Empty Gemini response');
    }
    return { reply, source: 'gemini' };
  } catch (err) {
    console.warn('[AI Assistant Fallback]', err instanceof Error ? err.message : err);
    return {
      reply: buildFallbackAssistantReply(userMessage, context),
      source: 'fallback',
    };
  }
}

function buildFallbackAssistantReply(
  userMessage: string,
  context: AssistantUserContext
): string {
  const topCategory = [...context.categoryTotals].sort((a, b) => b.total - a.total)[0];
  const remaining = (context.budgetLimit ?? context.monthlyIncomeBudget) - context.currentMonthTotalSpent;

  return [
    `[Fallback Mode — Gemini API key not configured or unavailable]`,
    `Hi ${context.displayName}! Based on your recorded data:`,
    `• Total spent this month: ${context.preferredCurrency} ${context.currentMonthTotalSpent.toFixed(2)}`,
    `• Remaining budget: ${context.preferredCurrency} ${remaining.toFixed(2)}`,
    topCategory
      ? `• Highest spending category: ${topCategory.category} (${context.preferredCurrency} ${topCategory.total.toFixed(2)})`
      : `• No category spending recorded yet this month.`,
    context.activeGoals.length > 0
      ? `• Active savings goals: ${context.activeGoals.length} (e.g., "${context.activeGoals[0].title}")`
      : `• You haven't created a savings goal yet — setting one up helps build consistent habits!`,
    `\nTip for "${userMessage}": Review your recurring small expenses and try setting a weekly check-in.`,
  ].join('\n');
}
