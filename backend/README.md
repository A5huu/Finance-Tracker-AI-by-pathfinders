# Finance Tracker Backend

Python FastAPI backend for the Finance Tracker application.

## Setup

1. Install Python 3.8+ if not already installed

2. Install dependencies:
```bash
pip install -r requirements.txt
```

## Running the Backend

```bash
python main.py
```

Or with uvicorn:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at: http://localhost:8000

API documentation (Swagger UI): http://localhost:8000/docs

## API Endpoints

### Transactions
- `POST /api/transactions` - Create transaction
- `GET /api/transactions` - List transactions (with filters)
- `GET /api/transactions/{id}` - Get transaction
- `PUT /api/transactions/{id}` - Update transaction
- `DELETE /api/transactions/{id}` - Delete transaction

### Budgets
- `POST /api/budgets` - Create budget
- `GET /api/budgets` - List budgets
- `GET /api/budgets/{id}` - Get budget
- `PUT /api/budgets/{id}` - Update budget
- `DELETE /api/budgets/{id}` - Delete budget

### Analytics
- `GET /api/analytics/summary` - Financial summary
- `GET /api/analytics/budget-status` - Budget status
- `GET /api/categories` - List all categories

## Database

SQLite database file: `finance_tracker.db` (auto-created on first run)
