from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List

# Transaction Schemas
class TransactionBase(BaseModel):
    amount: float = Field(..., gt=0, description="Transaction amount (must be positive)")
    description: str = Field(..., min_length=1, max_length=200)
    category: str
    type: str = Field(..., pattern="^(income|expense)$")
    date: Optional[datetime] = None

class TransactionCreate(TransactionBase):
    pass

class TransactionUpdate(BaseModel):
    amount: Optional[float] = Field(None, gt=0)
    description: Optional[str] = Field(None, min_length=1, max_length=200)
    category: Optional[str] = None
    type: Optional[str] = Field(None, pattern="^(income|expense)$")
    date: Optional[datetime] = None

class Transaction(TransactionBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Budget Schemas
class BudgetBase(BaseModel):
    category: str
    amount: float = Field(..., gt=0)
    period: str = Field(default="monthly", pattern="^(monthly|weekly|yearly)$")

class BudgetCreate(BudgetBase):
    pass

class BudgetUpdate(BaseModel):
    amount: Optional[float] = Field(None, gt=0)
    period: Optional[str] = Field(None, pattern="^(monthly|weekly|yearly)$")

class Budget(BudgetBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Analytics Schemas
class CategorySummary(BaseModel):
    category: str
    total: float
    count: int
    percentage: float

class FinancialSummary(BaseModel):
    total_income: float
    total_expenses: float
    net_savings: float
    expense_by_category: List[CategorySummary]
    income_by_category: List[CategorySummary]

class BudgetStatus(BaseModel):
    category: str
    budget_amount: float
    spent: float
    remaining: float
    percentage_used: float
    status: str  # 'safe', 'warning', 'exceeded'
