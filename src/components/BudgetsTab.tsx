import { useState, useEffect } from 'react';
import { budgetsApi, analyticsApi, categoriesApi, Budget, BudgetStatus } from '../api';

export function BudgetsTab() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [budgetStatus, setBudgetStatus] = useState<BudgetStatus[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<'monthly' | 'weekly' | 'yearly'>('monthly');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
    period: 'monthly' as 'monthly' | 'weekly' | 'yearly',
  });
  const [editingId, setEditingId] = useState<number | null>(null);

  useEffect(() => {
    loadData();
  }, [selectedPeriod]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [budgetsList, status, cats] = await Promise.all([
        budgetsApi.getAll(),
        analyticsApi.getBudgetStatus(selectedPeriod),
        categoriesApi.getAll(),
      ]);
      setBudgets(budgetsList);
      setBudgetStatus(status);
      setCategories(cats);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const budgetData = {
        category: formData.category,
        amount: parseFloat(formData.amount),
        period: formData.period,
      };

      if (editingId) {
        await budgetsApi.update(editingId, budgetData);
      } else {
        await budgetsApi.create(budgetData);
      }

      setShowForm(false);
      resetForm();
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save budget');
    }
  };

  const handleEdit = (budget: Budget) => {
    setFormData({
      category: budget.category,
      amount: budget.amount.toString(),
      period: budget.period,
    });
    setEditingId(budget.id!);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this budget?')) return;
    try {
      await budgetsApi.delete(id);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete budget');
    }
  };

  const resetForm = () => {
    setFormData({
      category: '',
      amount: '',
      period: 'monthly',
    });
    setEditingId(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'safe':
        return '#10b981';
      case 'warning':
        return '#f59e0b';
      case 'exceeded':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'safe':
        return 'On Track';
      case 'warning':
        return 'Warning';
      case 'exceeded':
        return 'Over Budget';
      default:
        return status;
    }
  };

  if (loading && budgets.length === 0) {
    return <div className="loading">Loading budgets...</div>;
  }

  return (
    <div className="budgets-tab">
      <div className="tab-header">
        <h2>Budgets</h2>
        <button
          className="btn btn-primary"
          onClick={() => {
            resetForm();
            setShowForm(!showForm);
          }}
        >
          {showForm ? 'Cancel' : '+ Add Budget'}
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {showForm && (
        <div className="budget-form card">
          <h3>{editingId ? 'Edit Budget' : 'New Budget'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Category</label>
              <input
                type="text"
                list="budget-categories"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="Select or type category"
                required
                disabled={!!editingId}
              />
              <datalist id="budget-categories">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Amount</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="form-group">
                <label>Period</label>
                <select
                  value={formData.period}
                  onChange={(e) => setFormData({ ...formData, period: e.target.value as any })}
                  required
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Update' : 'Create'} Budget
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="period-selector card">
        <label>View Period:</label>
        <div className="btn-group">
          <button
            className={selectedPeriod === 'weekly' ? 'active' : ''}
            onClick={() => setSelectedPeriod('weekly')}
          >
            Weekly
          </button>
          <button
            className={selectedPeriod === 'monthly' ? 'active' : ''}
            onClick={() => setSelectedPeriod('monthly')}
          >
            Monthly
          </button>
          <button
            className={selectedPeriod === 'yearly' ? 'active' : ''}
            onClick={() => setSelectedPeriod('yearly')}
          >
            Yearly
          </button>
        </div>
      </div>

      <div className="budget-status-list">
        {budgetStatus.length === 0 ? (
          <div className="empty-state card">
            <p>No budget data available for this period. Add some budgets to get started!</p>
          </div>
        ) : (
          budgetStatus.map((status) => (
            <div key={status.category} className="budget-status-card card">
              <div className="budget-status-header">
                <h4>{status.category}</h4>
                <span
                  className="status-badge"
                  style={{ backgroundColor: getStatusColor(status.status) }}
                >
                  {getStatusLabel(status.status)}
                </span>
              </div>

              <div className="budget-amounts">
                <div className="amount-item">
                  <span className="label">Budget:</span>
                  <span className="value">${status.budget_amount.toFixed(2)}</span>
                </div>
                <div className="amount-item">
                  <span className="label">Spent:</span>
                  <span className="value spent">${status.spent.toFixed(2)}</span>
                </div>
                <div className="amount-item">
                  <span className="label">Remaining:</span>
                  <span className={`value ${status.remaining < 0 ? 'negative' : ''}`}>
                    ${status.remaining.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(status.percentage_used, 100)}%`,
                    backgroundColor: getStatusColor(status.status),
                  }}
                />
              </div>
              <div className="progress-label">{status.percentage_used.toFixed(1)}% used</div>

              <div className="budget-actions">
                {budgets.find((b) => b.category === status.category) && (
                  <>
                    <button
                      className="btn-icon"
                      onClick={() => handleEdit(budgets.find((b) => b.category === status.category)!)}
                      title="Edit"
                    >
                      ✏️
                    </button>
                    <button
                      className="btn-icon"
                      onClick={() =>
                        handleDelete(budgets.find((b) => b.category === status.category)!.id!)
                      }
                      title="Delete"
                    >
                      🗑️
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {budgets.length > 0 && (
        <div className="all-budgets card">
          <h3>All Budgets</h3>
          <div className="budget-list">
            {budgets.map((budget) => (
              <div key={budget.id} className="budget-item">
                <div className="budget-info">
                  <span className="category">{budget.category}</span>
                  <span className="period">{budget.period}</span>
                </div>
                <div className="budget-amount">${budget.amount.toFixed(2)}</div>
                <div className="budget-item-actions">
                  <button className="btn-icon" onClick={() => handleEdit(budget)} title="Edit">
                    ✏️
                  </button>
                  <button className="btn-icon" onClick={() => handleDelete(budget.id!)} title="Delete">
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
