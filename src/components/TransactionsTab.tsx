import { useState, useEffect } from 'react';
import { transactionsApi, categoriesApi, Transaction } from '../api';
import { TextGeneration } from '@runanywhere/web-llamacpp';
import { useModelLoader } from '../hooks/useModelLoader';
import { ModelCategory } from '@runanywhere/web';

export function TransactionsTab() {
  const loader = useModelLoader(ModelCategory.Language);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    category: '',
    type: 'expense' as 'income' | 'expense',
    date: new Date().toISOString().split('T')[0],
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  
  // AI categorization
  const [aiCategorizing, setAiCategorizing] = useState(false);
  
  // Filters
  const [filterType, setFilterType] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');

  useEffect(() => {
    loadData();
  }, [filterType, filterCategory]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [txns, cats] = await Promise.all([
        transactionsApi.getAll({
          type: filterType || undefined,
          category: filterCategory || undefined,
        }),
        categoriesApi.getAll(),
      ]);
      setTransactions(txns);
      setCategories(cats);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const categorizeWithAI = async (description: string): Promise<string> => {
    // Ensure model is loaded
    if (loader.state !== 'ready') {
      const ok = await loader.ensure();
      if (!ok) {
        alert('AI model not loaded. Please load the model first.');
        return 'Other';
      }
    }
    
    try {
      setAiCategorizing(true);

      const prompt = `Given this transaction description, determine the most appropriate category from this list: ${categories.join(', ')}.

Transaction: "${description}"

Respond with ONLY the category name, nothing else.`;

      const { stream } = await TextGeneration.generateStream(prompt, {
        systemPrompt: 'You are a financial categorization assistant. Always respond with exactly one category name.',
        maxTokens: 20,
        temperature: 0.3,
      });

      let response = '';
      for await (const token of stream) {
        response += token;
      }

      const category = response.trim();
      return categories.includes(category) ? category : 'Other';
    } catch (err) {
      console.error('AI categorization failed:', err);
      return 'Other';
    } finally {
      setAiCategorizing(false);
    }
  };

  const handleAICategorize = async () => {
    if (!formData.description) return;
    const category = await categorizeWithAI(formData.description);
    setFormData({ ...formData, category });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const transactionData = {
        amount: parseFloat(formData.amount),
        description: formData.description,
        category: formData.category,
        type: formData.type,
        date: formData.date ? new Date(formData.date).toISOString() : new Date().toISOString(),
      };

      if (editingId) {
        await transactionsApi.update(editingId, transactionData);
      } else {
        await transactionsApi.create(transactionData);
      }

      setShowForm(false);
      resetForm();
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction');
    }
  };

  const handleEdit = (transaction: Transaction) => {
    setFormData({
      amount: transaction.amount.toString(),
      description: transaction.description,
      category: transaction.category,
      type: transaction.type,
      date: transaction.date?.split('T')[0] || new Date().toISOString().split('T')[0],
    });
    setEditingId(transaction.id!);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return;
    try {
      await transactionsApi.delete(id);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete transaction');
    }
  };

  const resetForm = () => {
    setFormData({
      amount: '',
      description: '',
      category: '',
      type: 'expense',
      date: new Date().toISOString().split('T')[0],
    });
    setEditingId(null);
  };

  if (loading && transactions.length === 0) {
    return <div className="loading">Loading transactions...</div>;
  }

  return (
    <div className="transactions-tab">
      <div className="tab-header">
        <h2>Transactions</h2>
        <button
          className="btn btn-primary"
          onClick={() => {
            resetForm();
            setShowForm(!showForm);
          }}
        >
          {showForm ? 'Cancel' : '+ Add Transaction'}
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {showForm && (
        <div className="transaction-form card">
          <h3>{editingId ? 'Edit Transaction' : 'New Transaction'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as 'income' | 'expense' })}
                  required
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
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
            </div>

            <div className="form-group">
              <label>Description</label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="What was this transaction for?"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group" style={{ flex: 1 }}>
                <label>Category</label>
                <input
                  type="text"
                  list="categories"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="Select or type category"
                  required
                />
                <datalist id="categories">
                  {categories.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleAICategorize}
                disabled={!formData.description || aiCategorizing}
                style={{ marginTop: '24px' }}
              >
                {aiCategorizing ? 'AI Categorizing...' : 'AI Categorize'}
              </button>
            </div>

            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Update' : 'Create'} Transaction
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

      <div className="filters card">
        <div className="form-row">
          <div className="form-group">
            <label>Filter by Type</label>
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              <option value="">All</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>
          <div className="form-group">
            <label>Filter by Category</label>
            <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="transactions-list">
        {transactions.length === 0 ? (
          <div className="empty-state card">
            <p>No transactions yet. Add your first transaction to get started!</p>
          </div>
        ) : (
          transactions.map((txn) => (
            <div key={txn.id} className={`transaction-item card ${txn.type}`}>
              <div className="transaction-main">
                <div className="transaction-info">
                  <h4>{txn.description}</h4>
                  <div className="transaction-meta">
                    <span className="category">{txn.category}</span>
                    <span className="date">{new Date(txn.date!).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="transaction-amount">
                  <span className={`amount ${txn.type}`}>
                    {txn.type === 'income' ? '+' : '-'}${txn.amount.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="transaction-actions">
                <button className="btn-icon" onClick={() => handleEdit(txn)} title="Edit">
                  ✏️
                </button>
                <button className="btn-icon" onClick={() => handleDelete(txn.id!)} title="Delete">
                  🗑️
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
