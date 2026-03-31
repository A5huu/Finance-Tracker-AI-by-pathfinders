from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import List, Optional
from datetime import datetime, timedelta
from dateutil.relativedelta import relativedelta

from database import get_db, init_db, Transaction as TransactionModel, Budget as BudgetModel
from schemas import (
    Transaction, TransactionCreate, TransactionUpdate,
    Budget, BudgetCreate, BudgetUpdate,
    FinancialSummary, CategorySummary, BudgetStatus
)

app = FastAPI(title="Finance Tracker API", version="1.0.0")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
def startup_event():
    init_db()

# Health check
@app.get("/")
def read_root():
    return {"status": "healthy", "message": "Finance Tracker API is running"}

# ============= TRANSACTION ENDPOINTS =============

@app.post("/api/transactions", response_model=Transaction, status_code=201)
def create_transaction(transaction: TransactionCreate, db: Session = Depends(get_db)):
    """Create a new transaction"""
    db_transaction = TransactionModel(**transaction.model_dump())
    if not db_transaction.date:
        db_transaction.date = datetime.utcnow()
    
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    return db_transaction

@app.get("/api/transactions", response_model=List[Transaction])
def get_transactions(
    skip: int = 0,
    limit: int = 100,
    type: Optional[str] = None,
    category: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    db: Session = Depends(get_db)
):
    """Get all transactions with optional filters"""
    query = db.query(TransactionModel)
    
    if type:
        query = query.filter(TransactionModel.type == type)
    if category:
        query = query.filter(TransactionModel.category == category)
    if start_date:
        query = query.filter(TransactionModel.date >= start_date)
    if end_date:
        query = query.filter(TransactionModel.date <= end_date)
    
    transactions = query.order_by(TransactionModel.date.desc()).offset(skip).limit(limit).all()
    return transactions

@app.get("/api/transactions/{transaction_id}", response_model=Transaction)
def get_transaction(transaction_id: int, db: Session = Depends(get_db)):
    """Get a specific transaction by ID"""
    transaction = db.query(TransactionModel).filter(TransactionModel.id == transaction_id).first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction

@app.put("/api/transactions/{transaction_id}", response_model=Transaction)
def update_transaction(transaction_id: int, transaction_update: TransactionUpdate, db: Session = Depends(get_db)):
    """Update a transaction"""
    db_transaction = db.query(TransactionModel).filter(TransactionModel.id == transaction_id).first()
    if not db_transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    update_data = transaction_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_transaction, field, value)
    
    db_transaction.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_transaction)
    return db_transaction

@app.delete("/api/transactions/{transaction_id}", status_code=204)
def delete_transaction(transaction_id: int, db: Session = Depends(get_db)):
    """Delete a transaction"""
    transaction = db.query(TransactionModel).filter(TransactionModel.id == transaction_id).first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    db.delete(transaction)
    db.commit()
    return None
#gitshit
# ============= BUDGET ENDPOINTS =============

@app.post("/api/budgets", response_model=Budget, status_code=201)
def create_budget(budget: BudgetCreate, db: Session = Depends(get_db)):
    """Create a new budget for a category"""
    existing = db.query(BudgetModel).filter(BudgetModel.category == budget.category).first()
    if existing:
        raise HTTPException(status_code=400, detail="Budget for this category already exists")
    
    db_budget = BudgetModel(**budget.model_dump())
    db.add(db_budget)
    db.commit()
    db.refresh(db_budget)
    return db_budget

@app.get("/api/budgets", response_model=List[Budget])
def get_budgets(db: Session = Depends(get_db)):
    """Get all budgets"""
    budgets = db.query(BudgetModel).all()
    return budgets

@app.get("/api/budgets/{budget_id}", response_model=Budget)
def get_budget(budget_id: int, db: Session = Depends(get_db)):
    """Get a specific budget by ID"""
    budget = db.query(BudgetModel).filter(BudgetModel.id == budget_id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    return budget

@app.put("/api/budgets/{budget_id}", response_model=Budget)
def update_budget(budget_id: int, budget_update: BudgetUpdate, db: Session = Depends(get_db)):
    """Update a budget"""
    db_budget = db.query(BudgetModel).filter(BudgetModel.id == budget_id).first()
    if not db_budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    
    update_data = budget_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_budget, field, value)
    
    db_budget.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_budget)
    return db_budget

@app.delete("/api/budgets/{budget_id}", status_code=204)
def delete_budget(budget_id: int, db: Session = Depends(get_db)):
    """Delete a budget"""
    budget = db.query(BudgetModel).filter(BudgetModel.id == budget_id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    
    db.delete(budget)
    db.commit()
    return None

# ============= ANALYTICS ENDPOINTS =============

@app.get("/api/analytics/summary", response_model=FinancialSummary)
def get_financial_summary(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    db: Session = Depends(get_db)
):
    """Get financial summary with income/expense breakdown by category"""
    query = db.query(TransactionModel)
    
    if start_date:
        query = query.filter(TransactionModel.date >= start_date)
    if end_date:
        query = query.filter(TransactionModel.date <= end_date)
    
    transactions = query.all()
    
    # Calculate totals
    total_income = sum(t.amount for t in transactions if t.type == 'income')
    total_expenses = sum(t.amount for t in transactions if t.type == 'expense')
    net_savings = total_income - total_expenses
    
    # Group by category
    expense_by_cat = {}
    income_by_cat = {}
    
    for t in transactions:
        if t.type == 'expense':
            if t.category not in expense_by_cat:
                expense_by_cat[t.category] = {'total': 0, 'count': 0}
            expense_by_cat[t.category]['total'] += t.amount
            expense_by_cat[t.category]['count'] += 1
        else:
            if t.category not in income_by_cat:
                income_by_cat[t.category] = {'total': 0, 'count': 0}
            income_by_cat[t.category]['total'] += t.amount
            income_by_cat[t.category]['count'] += 1
    
    # Format expense categories
    expense_categories = [
        CategorySummary(
            category=cat,
            total=data['total'],
            count=data['count'],
            percentage=(data['total'] / total_expenses * 100) if total_expenses > 0 else 0
        )
        for cat, data in expense_by_cat.items()
    ]
    
    # Format income categories
    income_categories = [
        CategorySummary(
            category=cat,
            total=data['total'],
            count=data['count'],
            percentage=(data['total'] / total_income * 100) if total_income > 0 else 0
        )
        for cat, data in income_by_cat.items()
    ]
    
    return FinancialSummary(
        total_income=total_income,
        total_expenses=total_expenses,
        net_savings=net_savings,
        expense_by_category=sorted(expense_categories, key=lambda x: x.total, reverse=True),
        income_by_category=sorted(income_categories, key=lambda x: x.total, reverse=True)
    )

@app.get("/api/analytics/budget-status", response_model=List[BudgetStatus])
def get_budget_status(period: str = "monthly", db: Session = Depends(get_db)):
    """Get budget status for all categories"""
    budgets = db.query(BudgetModel).filter(BudgetModel.period == period).all()
    
    # Calculate date range based on period
    now = datetime.utcnow()
    if period == "monthly":
        start_date = datetime(now.year, now.month, 1)
        end_date = start_date + relativedelta(months=1)
    elif period == "weekly":
        start_date = now - timedelta(days=now.weekday())
        end_date = start_date + timedelta(days=7)
    else:  # yearly
        start_date = datetime(now.year, 1, 1)
        end_date = datetime(now.year + 1, 1, 1)
    
    budget_statuses = []
    for budget in budgets:
        # Calculate spent amount for this category in the period
        spent = db.query(func.sum(TransactionModel.amount)).filter(
            TransactionModel.category == budget.category,
            TransactionModel.type == 'expense',
            TransactionModel.date >= start_date,
            TransactionModel.date < end_date
        ).scalar() or 0.0
        
        remaining = budget.amount - spent
        percentage_used = (spent / budget.amount * 100) if budget.amount > 0 else 0
        
        # Determine status
        if percentage_used >= 100:
            status = "exceeded"
        elif percentage_used >= 80:
            status = "warning"
        else:
            status = "safe"
        
        budget_statuses.append(BudgetStatus(
            category=budget.category,
            budget_amount=budget.amount,
            spent=spent,
            remaining=remaining,
            percentage_used=percentage_used,
            status=status
        ))
    
    return budget_statuses

@app.get("/api/categories")
def get_categories(db: Session = Depends(get_db)):
    """Get all unique categories from transactions and budgets"""
    transaction_categories = db.query(TransactionModel.category).distinct().all()
    budget_categories = db.query(BudgetModel.category).distinct().all()
    
    all_categories = set([c[0] for c in transaction_categories] + [c[0] for c in budget_categories])
    
    # Add common categories if none exist
    if not all_categories:
        all_categories = {
            "Groceries", "Rent", "Utilities", "Transportation", "Entertainment",
            "Healthcare", "Dining", "Shopping", "Education", "Savings",
            "Salary", "Freelance", "Investments", "Other"
        }
    
    return {"categories": sorted(list(all_categories))}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
