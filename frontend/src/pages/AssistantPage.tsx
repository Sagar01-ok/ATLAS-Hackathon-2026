import React, { useEffect, useState } from 'react';
import { Bot, Send, Trash2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import { AIMessage } from '../types';
import { Button, Card, LoadingSpinner } from '../components/UI';

const SUGGESTED_QUESTIONS = [
  'Where did most of my money go this month?',
  'Am I spending too much on food?',
  'How can I reduce unnecessary spending?',
  'Am I on track to achieve my savings goal?',
];

export function AssistantPage() {
  const { showToast } = useToast();
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    apiRequest<{ messages: AIMessage[] }>('/ai/chat')
      .then((res) => setMessages(res.messages))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const sendMessage = async (text: string) => {
    if (!text.trim() || sending) return;
    setSending(true);
    setInput('');
    try {
      const res = await apiRequest<{ messages: AIMessage[] }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      });
      setMessages(res.messages);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to get AI response', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await apiRequest('/ai/chat', { method: 'DELETE' });
      setMessages([]);
      showToast('Chat history cleared', 'info');
    } catch {
      showToast('Failed to clear chat', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading SpendSmart AI..." />;

  return (
    <div className="space-y-4 h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl uppercase">SpendSmart AI</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Educational budgeting guidance grounded in your actual database records.
          </p>
        </div>
        {messages.length > 0 && (
          <Button variant="secondary" onClick={handleClear}>
            <Trash2 className="w-4 h-4" /> Clear Chat
          </Button>
        )}
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden p-4">
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <div className="p-3 rounded-2xl bg-[#2563FF]/10 text-[#2563FF] mb-3">
                <Bot className="w-7 h-7" />
              </div>
              <h2 className="font-semibold text-lg mb-1">Ask SpendSmart AI</h2>
              <p className="text-sm text-[var(--text-secondary)] max-w-md mb-6">
                Ask about your spending patterns, recurring expenses, or savings goals.
              </p>
              <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    className="text-xs px-3 py-2 rounded-xl border border-[var(--border-color)] hover:border-[#2563FF] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#2563FF] text-white'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="text-xs text-[var(--text-secondary)] animate-pulse">
              SpendSmart AI is thinking...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="pt-3 mt-3 border-t border-[var(--border-color)] flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your spending, budgets, or savings..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:border-[#2563FF]"
          />
          <Button type="submit" disabled={sending || !input.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </Card>
    </div>
  );
}
