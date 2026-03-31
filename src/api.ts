// API service for backend communication
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface Transaction {
  id?: number;
  amount: number;
  description: string;
  category: string;
  type: 'income' | 'expense';
  date?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Budget {
  id?: number;
  category: string;
  amount: number;
  period: 'monthly' | 'weekly' | 'yearly';
  created_at?: string;
  updated_at?: string;
}

export interface CategorySummary {
  category: string;
  total: number;
  count: number;
  percentage: number;
}

export interface FinancialSummary {
  total_income: number;
  total_expenses: number;
  net_savings: number;
  expense_by_category: CategorySummary[];
  income_by_category: CategorySummary[];
}

export interface BudgetStatus {
  category: string;
  budget_amount: number;
  spent: number;
  remaining: number;
  percentage_used: number;
  status: 'safe' | 'warning' | 'exceeded';
}

// Transactions API
export const transactionsApi = {
  async create(transaction: Omit<Transaction, 'id'>): Promise<Transaction> {
    const response = await fetch(`${API_BASE_URL}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transaction),
    });
    if (!response.ok) throw new Error('Failed to create transaction');
    return response.json();
  },

  async getAll(filters?: {
    type?: string;
    category?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<Transaction[]> {
    const params = new URLSearchParams();
    if (filters?.type) params.append('type', filters.type);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.start_date) params.append('start_date', filters.start_date);
    if (filters?.end_date) params.append('end_date', filters.end_date);
    
    const response = await fetch(`${API_BASE_URL}/api/transactions?${params}`);
    if (!response.ok) throw new Error('Failed to fetch transactions');
    return response.json();
  },

  async getById(id: number): Promise<Transaction> {
    const response = await fetch(`${API_BASE_URL}/api/transactions/${id}`);
    if (!response.ok) throw new Error('Failed to fetch transaction');
    return response.json();
  },

  async update(id: number, updates: Partial<Transaction>): Promise<Transaction> {
    const response = await fetch(`${API_BASE_URL}/api/transactions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) throw new Error('Failed to update transaction');
    return response.json();
  },

  async delete(id: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/transactions/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete transaction');
  },
};

// Budgets API
export const budgetsApi = {
  async create(budget: Omit<Budget, 'id'>): Promise<Budget> {
    const response = await fetch(`${API_BASE_URL}/api/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(budget),
    });
    if (!response.ok) throw new Error('Failed to create budget');
    return response.json();
  },

  async getAll(): Promise<Budget[]> {
    const response = await fetch(`${API_BASE_URL}/api/budgets`);
    if (!response.ok) throw new Error('Failed to fetch budgets');
    return response.json();
  },

  async update(id: number, updates: Partial<Budget>): Promise<Budget> {
    const response = await fetch(`${API_BASE_URL}/api/budgets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) throw new Error('Failed to update budget');
    return response.json();
  },

  async delete(id: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/budgets/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete budget');
  },
};

// Analytics API
export const analyticsApi = {
  async getSummary(startDate?: string, endDate?: string): Promise<FinancialSummary> {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    const response = await fetch(`${API_BASE_URL}/api/analytics/summary?${params}`);
    if (!response.ok) throw new Error('Failed to fetch summary');
    return response.json();
  },

  async getBudgetStatus(period: string = 'monthly'): Promise<BudgetStatus[]> {
    const response = await fetch(`${API_BASE_URL}/api/analytics/budget-status?period=${period}`);
    if (!response.ok) throw new Error('Failed to fetch budget status');
    return response.json();
  },
};

// Categories API
export const categoriesApi = {
  async getAll(): Promise<string[]> {
    const response = await fetch(`${API_BASE_URL}/api/categories`);
    if (!response.ok) throw new Error('Failed to fetch categories');
    const data = await response.json();
    return data.categories;
  },
};
