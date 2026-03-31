import { useState, useRef, useEffect, useCallback } from 'react';
import { ModelCategory } from '@runanywhere/web';
import { TextGeneration } from '@runanywhere/web-llamacpp';
import { useModelLoader } from '../hooks/useModelLoader';
import { ModelBanner } from './ModelBanner';
import { transactionsApi, budgetsApi, analyticsApi } from '../api';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  stats?: { tokens: number; tokPerSec: number; latencyMs: number };
}

export function ChatTab() {
  const loader = useModelLoader(ModelCategory.Language);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'Hi! I\'m your AI financial assistant. Ask me anything about your finances, spending patterns, budgets, or get financial advice. For example:\n\n- "How much did I spend on groceries this month?"\n- "What\'s my biggest expense category?"\n- "Am I staying within my budget?"\n- "Give me tips to save more money"',
    },
  ]);
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const cancelRef = useRef<(() => void) | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const getFinancialContext = async () => {
    try {
      const [transactions, budgets, summary, budgetStatus] = await Promise.all([
        transactionsApi.getAll().catch(() => []),
        budgetsApi.getAll().catch(() => []),
        analyticsApi.getSummary().catch(() => null),
        analyticsApi.getBudgetStatus('monthly').catch(() => []),
      ]);

      return {
        transactions: transactions.slice(0, 20), // Recent transactions
        budgets,
        summary,
        budgetStatus,
      };
    } catch {
      return null;
    }
  };

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || generating) return;

    // Ensure model is loaded
    if (loader.state !== 'ready') {
      const ok = await loader.ensure();
      if (!ok) return;
    }

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setGenerating(true);

    // Add empty assistant message for streaming
    const assistantIdx = messages.length + 1;
    setMessages((prev) => [...prev, { role: 'assistant', text: '' }]);

    try {
      // Get financial context
      const context = await getFinancialContext();
      
      // Build enhanced prompt with financial context
      let enhancedPrompt = text;
      if (context && context.summary) {
        const contextInfo = `
Financial Context:
- Total Income: $${context.summary.total_income.toFixed(2)}
- Total Expenses: $${context.summary.total_expenses.toFixed(2)}
- Net Savings: $${context.summary.net_savings.toFixed(2)}
- Top Expenses: ${context.summary.expense_by_category.slice(0, 3).map(c => `${c.category} ($${c.total.toFixed(2)})`).join(', ')}
${context.budgetStatus.length > 0 ? `- Budget Alerts: ${context.budgetStatus.filter(b => b.status !== 'safe').map(b => `${b.category} (${b.percentage_used.toFixed(0)}% used)`).join(', ')}` : ''}

User Question: ${text}`;
        enhancedPrompt = contextInfo;
      }

      const systemPrompt = `You are a helpful financial advisor AI assistant. You have access to the user's financial data and can answer questions about their spending, income, budgets, and provide financial advice. Be concise, accurate, and helpful. Use specific numbers from the context when available.`;

      const { stream, result: resultPromise, cancel } = await TextGeneration.generateStream(enhancedPrompt, {
        systemPrompt,
        maxTokens: 512,
        temperature: 0.7,
      });
      cancelRef.current = cancel;

      let accumulated = '';
      for await (const token of stream) {
        accumulated += token;
        setMessages((prev) => {
          const updated = [...prev];
          updated[assistantIdx] = { role: 'assistant', text: accumulated };
          return updated;
        });
      }

      const result = await resultPromise;
      setMessages((prev) => {
        const updated = [...prev];
        updated[assistantIdx] = {
          role: 'assistant',
          text: result.text || accumulated,
          stats: {
            tokens: result.tokensUsed,
            tokPerSec: result.tokensPerSecond,
            latencyMs: result.latencyMs,
          },
        };
        return updated;
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setMessages((prev) => {
        const updated = [...prev];
        updated[assistantIdx] = { role: 'assistant', text: `Error: ${msg}` };
        return updated;
      });
    } finally {
      cancelRef.current = null;
      setGenerating(false);
    }
  }, [input, generating, messages.length, loader]);

  const handleCancel = () => {
    cancelRef.current?.();
  };

  return (
    <div className="tab-panel chat-panel">
      <ModelBanner
        state={loader.state}
        progress={loader.progress}
        error={loader.error}
        onLoad={loader.ensure}
        label="LLM"
      />

      <div className="message-list" ref={listRef}>
        {messages.map((msg, i) => (
          <div key={i} className={`message message-${msg.role}`}>
            <div className="message-bubble">
              <p style={{ whiteSpace: 'pre-wrap' }}>{msg.text || '...'}</p>
              {msg.stats && (
                <div className="message-stats">
                  {msg.stats.tokens} tokens · {msg.stats.tokPerSec.toFixed(1)} tok/s · {msg.stats.latencyMs.toFixed(0)}ms
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <form
        className="chat-input"
        onSubmit={(e) => { e.preventDefault(); send(); }}
      >
        <input
          type="text"
          placeholder="Ask about your finances..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={generating}
        />
        {generating ? (
          <button type="button" className="btn" onClick={handleCancel}>Stop</button>
        ) : (
          <button type="submit" className="btn btn-primary" disabled={!input.trim()}>Send</button>
        )}
      </form>
    </div>
  );
}
