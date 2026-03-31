# AI Finance Tracker

A modern, privacy-first finance tracking application powered by on-device AI using RunAnywhere SDK. Track your income, expenses, budgets, and get AI-powered financial insights - all without your data leaving your device!

## Features

### Core Features
- **Transaction Management**: Add, edit, and delete income/expense transactions
- **AI-Powered Categorization**: Automatically categorize transactions using on-device AI
- **Budget Tracking**: Set budgets per category with visual progress tracking
- **Budget Alerts**: Get warnings when approaching or exceeding budget limits
- **Financial Dashboard**: View comprehensive financial summaries with charts
- **AI Insights**: Generate personalized financial insights and recommendations
- **AI Chat Assistant**: Ask questions about your finances in natural language
- **Transaction Filters**: Filter by type, category, and date range

### Privacy-First Design
- All AI processing runs **on-device** via WebAssembly
- Financial data stored in your browser's local database
- Optional backend for data persistence (runs locally)
- No external API calls for AI features

## Tech Stack

### Frontend
- **React 19** with TypeScript
- **RunAnywhere Web SDK** for on-device AI
  - LLM (Language Model) for categorization, insights, and chat
  - WebAssembly-powered inference
- **Vite** for build tooling

### Backend
- **Python FastAPI** for REST API
- **SQLAlchemy** for database ORM
- **SQLite** for data storage

## Getting Started

### Prerequisites
- **Node.js 18+** (for frontend)
- **Python 3.8+** (for backend)
- Modern browser with WebAssembly support (Chrome 96+, Edge 96+)

### Installation

#### 1. Clone the Repository
```bash
cd "Finance-Tracker-AI-by-pathfinders"
```

#### 2. Install Frontend Dependencies
```bash
npm install
```

#### 3. Install Backend Dependencies
```bash
cd backend
pip install -r requirements.txt
cd ..
```

### Running the Application

You need to run both the frontend and backend servers:

#### Terminal 1: Start Backend Server
```bash
cd backend
python main.py
```

The backend API will be available at `http://localhost:8000`

You can view the API documentation at `http://localhost:8000/docs`

#### Terminal 2: Start Frontend Dev Server
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

### First-Time Setup

1. **Load AI Model**: When you first open the app, you'll be prompted to download the AI model (LFM-2-80M, ~80MB). This is required for AI features.

2. **Add Transactions**: Start by adding some transactions to see the app in action.

3. **Set Budgets**: Create budgets for different categories to track spending limits.

4. **Explore Dashboard**: View financial summaries and generate AI insights.

5. **Chat with AI**: Ask questions about your finances in the Chat tab.

## Usage Guide

### Adding Transactions

1. Go to the **Transactions** tab
2. Click **+ Add Transaction**
3. Fill in the details:
   - Type (Income/Expense)
   - Amount
   - Description
   - Category (or use **AI Categorize** button)
   - Date
4. Click **Create Transaction**

### Setting Budgets

1. Go to the **Budgets** tab
2. Click **+ Add Budget**
3. Set:
   - Category name
   - Budget amount
   - Period (Weekly/Monthly/Yearly)
4. View budget status with visual progress bars

### Dashboard Insights

1. Go to the **Dashboard** tab
2. Select time period (Week/Month/Year)
3. View:
   - Total income, expenses, and net savings
   - Expense/Income breakdown by category
   - Budget alerts
4. Click **Generate Insights** for AI-powered recommendations

### AI Chat Assistant

1. Go to the **AI Chat** tab
2. Ask questions like:
   - "How much did I spend on groceries this month?"
   - "What's my biggest expense category?"
   - "Give me tips to save more money"
   - "Am I staying within my budget?"

The AI will analyze your financial data and provide personalized responses.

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
- `PUT /api/budgets/{id}` - Update budget
- `DELETE /api/budgets/{id}` - Delete budget

### Analytics
- `GET /api/analytics/summary` - Financial summary with category breakdown
- `GET /api/analytics/budget-status` - Budget status for all categories
- `GET /api/categories` - List all unique categories

## Configuration

### Frontend Configuration

Edit `.env` file in the root directory:

```env
VITE_API_URL=http://localhost:8000
```

### Backend Configuration

The backend uses SQLite by default. The database file `finance_tracker.db` will be created automatically in the `backend` directory.

To use a different database, modify `backend/database.py`:

```python
SQLALCHEMY_DATABASE_URL = "sqlite:///./finance_tracker.db"
```

## Project Structure

```
Finance-Tracker-AI-by-pathfinders/
├── backend/                  # Python FastAPI backend
│   ├── main.py              # API endpoints
│   ├── database.py          # Database models
│   ├── schemas.py           # Pydantic schemas
│   ├── requirements.txt     # Python dependencies
│   └── README.md            # Backend documentation
├── src/
│   ├── components/          # React components
│   │   ├── ChatTab.tsx      # AI chat interface
│   │   ├── DashboardTab.tsx # Financial dashboard
│   │   ├── TransactionsTab.tsx
│   │   └── BudgetsTab.tsx
│   ├── styles/              # CSS stylesheets
│   ├── api.ts               # API service layer
│   ├── runanywhere.ts       # RunAnywhere SDK setup
│   └── App.tsx              # Main app component
├── .env                     # Environment variables
├── package.json             # Node dependencies
└── README.md                # This file
```

## AI Model Information

The app uses **LFM-2-80M** (Liquid Foundation Model) by default:
- Size: ~80MB download
- Architecture: Optimized for on-device inference
- Capabilities: Text generation, categorization, financial insights

Models are cached in the browser's OPFS storage for offline use.

## Browser Compatibility

| Feature | Chrome | Edge | Firefox | Safari |
|---------|--------|------|---------|--------|
| Basic Features | ✅ 96+ | ✅ 96+ | ⚠️ Limited | ⚠️ Limited |
| AI Features | ✅ 96+ | ✅ 96+ | ⚠️ Slow | ⚠️ Slow |
| WebGPU Acceleration | ✅ 120+ | ✅ 120+ | ❌ | ❌ |

**Recommended**: Chrome or Edge 120+ for best performance with WebGPU acceleration.

## Troubleshooting

### Backend won't start
- Make sure Python 3.8+ is installed: `python --version`
- Install dependencies: `pip install -r backend/requirements.txt`
- Check if port 8000 is available

### Frontend won't connect to backend
- Verify backend is running at `http://localhost:8000`
- Check `.env` file has correct `VITE_API_URL`
- Check browser console for CORS errors

### AI model won't load
- Ensure stable internet connection for first download
- Clear browser cache and try again
- Check browser console for errors
- Verify you have ~200MB free disk space

### Slow AI performance
- Enable WebGPU if using Chrome/Edge 120+
- Close other browser tabs
- Try a smaller model if available
- Performance varies by device

## Development

### Build for Production

```bash
npm run build
```

Output will be in the `dist/` directory.

### Run Production Preview

```bash
npm run preview
```

## Future Enhancements

- Receipt scanning with Vision AI
- Voice input for transactions
- Export data to CSV/PDF
- Multi-currency support
- Recurring transactions
- Financial goals tracking
- Advanced charts and visualizations
- Mobile app (React Native with RunAnywhere)

## Contributing

This is a learning project. Feel free to:
- Report bugs
- Suggest features
- Submit pull requests
- Fork and customize

## License

MIT License - feel free to use this project for learning or building your own finance tracker!

## Acknowledgments

- **RunAnywhere SDK** for making on-device AI accessible
- **FastAPI** for the excellent Python web framework
- **React** team for the amazing UI library

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the backend API docs at `http://localhost:8000/docs`
3. Check the browser console for errors

---

**Built with RunAnywhere Web SDK** - Privacy-first, on-device AI for the web.
