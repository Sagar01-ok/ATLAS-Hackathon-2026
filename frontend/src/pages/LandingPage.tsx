import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Lock,
  PieChart,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Button, Card, ThemeToggle } from '../components/UI';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Navbar */}
      <header className="border-b border-[var(--border-color)] sticky top-0 z-30 bg-[var(--bg-primary)]/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="font-display text-2xl tracking-wider">
            SPEND<span className="text-[#2563FF]">SMART</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/auth">
              <Button variant="secondary">Sign In</Button>
            </Link>
            <Link to="/auth?mode=register" className="hidden sm:inline-block">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#2563FF]/30 bg-[#2563FF]/10 text-[#2563FF] text-xs font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ATLAS Hackathon 2026 • EC1 Student Budget Coach</span>
          </div>
          <h1
            className="font-display uppercase tracking-wide leading-[1.02] mb-6"
            style={{ fontSize: 'clamp(2.5rem, 6vw, 4.75rem)' }}
          >
            Your money deserves a <span className="text-[#2563FF]">smarter</span> plan.
          </h1>
          <p className="text-lg sm:text-xl text-[var(--text-secondary)] leading-relaxed mb-8 max-w-2xl">
            Understand your spending, build better habits, and make your financial goals
            achievable with SpendSmart AI. Make every rupee count.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/auth?mode=register">
              <Button className="px-6 py-3 text-base">
                Start Budgeting Free <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <a href="#problem-solution">
              <Button variant="secondary" className="px-6 py-3 text-base">
                How It Works
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Problem to Solution */}
      <section
        id="problem-solution"
        className="border-y border-[var(--border-color)] bg-[var(--bg-secondary)] py-16 sm:py-20"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl sm:text-4xl uppercase mb-3">
            The Student Spending Gap
          </h2>
          <p className="text-[var(--text-secondary)] max-w-2xl mb-10">
            Students often overspend on small, recurring expenses—snacks, coffee, rides,
            subscriptions—and lack structured savings habits. SpendSmart turns daily awareness into
            lasting discipline.
          </p>
          <div className="grid md:grid-cols-3 gap-6">
            <Card>
              <div className="p-2.5 rounded-xl bg-[#2563FF]/10 text-[#2563FF] w-fit mb-4">
                <Bot className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-lg mb-2">1. AI Expense Categorisation</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Type what you spent in plain language. Gemini categorises it instantly with an
                explanation, confidence level, and transparent rule-based fallback.
              </p>
            </Card>
            <Card>
              <div className="p-2.5 rounded-xl bg-[#2563FF]/10 text-[#2563FF] w-fit mb-4">
                <Target className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-lg mb-2">2. Actionable Savings Goals</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Set target amounts and dates. Track contributions and see your suggested weekly
                savings pace to stay on track without guesswork.
              </p>
            </Card>
            <Card>
              <div className="p-2.5 rounded-xl bg-[#2563FF]/10 text-[#2563FF] w-fit mb-4">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-lg mb-2">3. Weekly Reports & Reminders</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Get clear weekly summaries comparing your spending, top categories, and recurring
                expenses—plus in-app alerts when budgets approach your threshold.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Features & Privacy */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="grid md:grid-cols-2 gap-8 items-start">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl uppercase mb-4">
              Built for Real Student Life
            </h2>
            <p className="text-[var(--text-secondary)] mb-6">
              From hostel budgets in INR to international student expenses in USD, EUR, or GBP,
              SpendSmart adapts to your reality.
            </p>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <PieChart className="w-5 h-5 text-[#2563FF] shrink-0 mt-0.5" />
                <span>
                  <strong>Smart Monthly Budgets:</strong> Total and category-level limits with
                  real-time progress bars.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <TrendingUp className="w-5 h-5 text-[#2563FF] shrink-0 mt-0.5" />
                <span>
                  <strong>SpendSmart AI Coach:</strong> Ask questions about your actual recorded
                  expenses and get grounded budgeting guidance.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#2563FF] shrink-0 mt-0.5" />
                <span>
                  <strong>Emergency Fund Planner:</strong> Prepare for unexpected expenses without
                  derailing your semester.
                </span>
              </li>
            </ul>
          </div>

          <Card className="border-[#2563FF]/30">
            <div className="flex items-center gap-3 mb-4">
              <Lock className="w-5 h-5 text-[#2563FF]" />
              <h3 className="font-semibold text-lg">Privacy-First Architecture</h3>
            </div>
            <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
              <li>• No bank passwords, card numbers, or payment credentials required.</li>
              <li>• Google Sign-In uses identity scopes only—never reads your Gmail.</li>
              <li>• Strict per-user database isolation and httpOnly cookie sessions.</li>
              <li>• Full account and data deletion available anytime in Settings.</li>
            </ul>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-color)] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[var(--text-secondary)]">
          <span className="font-display text-lg text-[var(--text-primary)]">
            SPEND<span className="text-[#2563FF]">SMART</span>
          </span>
          <span>Make every rupee count. • ATLAS Hackathon 2026</span>
        </div>
      </footer>
    </div>
  );
}
