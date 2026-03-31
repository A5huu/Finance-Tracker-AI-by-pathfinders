import { useState, useEffect } from 'react';
import { analyticsApi, FinancialSummary, BudgetStatus } from '../api';
import { TextGeneration } from '@runanywhere/web-llamacpp';
import { useModelLoader } from '../hooks/useModelLoader';
import { ModelCategory } from '@runanywhere/web';
import { ModelBanner } from './ModelBanner';

export function DashboardTab() {
  const loader = useModelLoader(ModelCategory.Language);
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [budgetStatus, setBudgetStatus] = useState<BudgetStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiInsights, setAiInsights] = useState<string>('');
  const [generatingInsights, setGeneratingInsights] = useState(false);
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    try {
      setLoading(true);
      const now = new Date();
      let startDate: Date;
      
      switch (period) {
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
      }

      const [summaryData, statusData] = await Promise.all([
        analyticsApi.getSummary(startDate.toISOString(), now.toISOString()),
        analyticsApi.getBudgetStatus('monthly'),
      ]);
      
      setSummary(summaryData);
      setBudgetStatus(statusData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const generateAIInsights = async () => {
    if (!summary) return;
    
    // Ensure model is loaded
    if (loader.state !== 'ready') {
      const ok = await loader.ensure();
      if (!ok) {
        setError('AI model not loaded. Please load the model first.');
        return;
      }
    }
    
    try {
      setGeneratingInsights(true);
      setError(null);

      // Prepare financial data for AI
      const topExpenseCategories = summary.expense_by_category.slice(0, 5);
      const budgetAlerts = budgetStatus.filter(b => b.status !== 'safe');

      const prompt = `Analyze this financial data and provide 3-4 brief, actionable insights:

Financial Summary (${period}):
- Total Income: $${summary.total_income.toFixed(2)}
- Total Expenses: $${summary.total_expenses.toFixed(2)}
- Net Savings: $${summary.net_savings.toFixed(2)}

Top Expense Categories:
${topExpenseCategories.map(cat => `- ${cat.category}: $${cat.total.toFixed(2)} (${cat.percentage.toFixed(1)}%)`).join('\n')}

${budgetAlerts.length > 0 ? `Budget Alerts:\n${budgetAlerts.map(b => `- ${b.category}: ${b.percentage_used.toFixed(1)}% used`).join('\n')}` : ''}

Provide specific, actionable recommendations to improve financial health.`;

      const { stream } = await TextGeneration.generateStream(prompt, {
        systemPrompt: 'You are a financial advisor AI. Provide clear, concise, and actionable financial insights. Be encouraging but honest.',
        maxTokens: 150,  // Reduced from 300 for faster generation
        temperature: 0.7,
      });

      let insights = '';
      for await (const token of stream) {
        insights += token;
        setAiInsights(insights);
      }
    } catch (err) {
      console.error('Failed to generate insights:', err);
      setError('Failed to generate AI insights');
    } finally {
      setGeneratingInsights(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (!summary) {
    return (
      <div className="empty-state card">
        <p>No financial data available yet. Start by adding some transactions!</p>
      </div>
    );
  }

  const savingsRate = summary.total_income > 0 
    ? (summary.net_savings / summary.total_income * 100).toFixed(1)
    : '0';

  return (
    <div className="dashboard-tab">
      <ModelBanner
        state={loader.state}
        progress={loader.progress}
        error={loader.error}
        onLoad={loader.ensure}
        label="LLM (for AI Insights)"
      />
      
      <div className="tab-header">
        <h2>Financial Dashboard</h2>
        <div className="period-selector">
          <button
            className={period === 'week' ? 'active' : ''}
            onClick={() => setPeriod('week')}
          >
            Week
          </button>
          <button
            className={period === 'month' ? 'active' : ''}
            onClick={() => setPeriod('month')}
          >
            Month
          </button>
          <button
            className={period === 'year' ? 'active' : ''}
            onClick={() => setPeriod('year')}
          >
            Year
          </button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="summary-cards">
        <div className="summary-card card income">
          <div className="card-header">
            <h3>Total Income</h3>
            <span className="icon">💰</span>
          </div>
          <div className="card-value">${summary.total_income.toFixed(2)}</div>
        </div>

        <div className="summary-card card expense">
          <div className="card-header">
            <h3>Total Expenses</h3>
            <span className="icon">💸</span>
          </div>
          <div className="card-value">${summary.total_expenses.toFixed(2)}</div>
        </div>

        <div className="summary-card card savings">
          <div className="card-header">
            <h3>Net Savings</h3>
            <span className="icon">🏦</span>
          </div>
          <div className={`card-value ${summary.net_savings < 0 ? 'negative' : ''}`}>
            ${summary.net_savings.toFixed(2)}
          </div>
          <div className="card-subtitle">Savings Rate: {savingsRate}%</div>
        </div>
      </div>

      <div className="insights-section">
        <div className="card">
          <div className="card-header">
            <h3>AI Financial Insights</h3>
            <button
              className="btn btn-primary"
              onClick={generateAIInsights}
              disabled={generatingInsights}
            >
              {generatingInsights ? '⏳ Generating... (this may take 30-60s)' : 'Generate Insights'}
            </button>
          </div>
          {generatingInsights && !aiInsights && (
            <div className="insights-placeholder">
              <div className="spinner" style={{ display: 'inline-block', marginRight: '8px' }}></div>
              AI is thinking... This takes time on CPU mode. Please wait...
            </div>
          )}
          {aiInsights ? (
            <div className="insights-content">
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>{aiInsights}</pre>
              {generatingInsights && <span style={{ opacity: 0.5 }}>▊</span>}
            </div>
          ) : (
            <p className="insights-placeholder">
              Click "Generate Insights" to get AI-powered financial recommendations based on your data.
            </p>
          )}
        </div>
      </div>

      <div className="charts-section">
        <div className="chart-card card">
          <h3>Expense Breakdown</h3>
          {summary.expense_by_category.length > 0 ? (
            <div className="category-breakdown">
              {summary.expense_by_category.map((cat, idx) => (
                <div key={idx} className="category-bar">
                  <div className="category-info">
                    <span className="category-name">{cat.category}</span>
                    <span className="category-amount">${cat.total.toFixed(2)}</span>
                  </div>
                  <div className="bar-container">
                    <div
                      className="bar-fill"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                  <span className="category-percentage">{cat.percentage.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-message">No expense data available</p>
          )}
        </div>

        <div className="chart-card card">
          <h3>Income Breakdown</h3>
          {summary.income_by_category.length > 0 ? (
            <div className="category-breakdown">
              {summary.income_by_category.map((cat, idx) => (
                <div key={idx} className="category-bar">
                  <div className="category-info">
                    <span className="category-name">{cat.category}</span>
                    <span className="category-amount">${cat.total.toFixed(2)}</span>
                  </div>
                  <div className="bar-container">
                    <div
                      className="bar-fill income"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                  <span className="category-percentage">{cat.percentage.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-message">No income data available</p>
          )}
        </div>
      </div>

      {budgetStatus.length > 0 && (
        <div className="budget-alerts card">
          <h3>Budget Alerts</h3>
          <div className="alerts-list">
            {budgetStatus
              .filter((b) => b.status !== 'safe')
              .map((budget) => (
                <div key={budget.category} className={`alert-item ${budget.status}`}>
                  <div className="alert-icon">
                    {budget.status === 'exceeded' ? '🚨' : '⚠️'}
                  </div>
                  <div className="alert-content">
                    <h4>{budget.category}</h4>
                    <p>
                      ${budget.spent.toFixed(2)} / ${budget.budget_amount.toFixed(2)} (
                      {budget.percentage_used.toFixed(1)}% used)
                    </p>
                  </div>
                </div>
              ))}
            {budgetStatus.filter((b) => b.status !== 'safe').length === 0 && (
              <p className="success-message">All budgets are on track!</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
