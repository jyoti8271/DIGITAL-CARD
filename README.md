# Credit Card Transactions & Rewards Dashboard

A consumer web application designed for tracking credit card transaction histories, viewing rich category spend breakdown analytics, making simulated card bill payments, earning coin rewards, and redeeming reward vouchers.

## 🚀 Tech Stack
* **Frontend**: Next.js 15 (React + TypeScript + TailwindCSS v4)
* **Backend**: FastAPI (Python 3.12)
* **Database**: PostgreSQL (with fallback to SQLite for local development out-of-the-box)
* **Charts**: Recharts

---

## 🛠️ Local Setup (Under 5 Minutes)

### Prerequisites
* **Python** (version 3.10+)
* **Node.js** (version 18+)

### Step 1: Clone & Configure
The project folder structure is as follows:
```
digital-alpha-assignment/
├── backend/            # FastAPI python backend
├── frontend/           # Next.js frontend
├── README.md           # This setup file
├── ASSUMPTIONS.md      # Product assumptions
├── DECISIONS.md        # Technical choices and architecture
├── AI-USAGE.md         # AI assistants logs
└── transactions.json   # Generated 10,000 transactions dataset
```

By default, the backend will automatically initialize a local SQLite file (`transactions.db`) in the `backend` directory if no PostgreSQL database is configured. If you would like to run it using PostgreSQL, create a `.env` file inside the `backend` directory:
```env
DATABASE_URL=postgresql://username:password@localhost:5432/dbname
```

### Step 2: Set Up and Run Backend
We provide a simple script that automates virtual environment setup, installs dependencies, seeds the database, and runs unit tests.

Open a terminal, navigate to the `backend` folder, and run the setup batch script:
```bash
cd backend
.\setup_backend.bat
```
*(Alternatively, run the manual commands:)*
```bash
# Create venv
python -m venv venv
# Activate venv (Windows)
.\venv\Scripts\activate.bat
# Install packages
pip install -r requirements.txt
# Seed Database with 10k transactions
python seed.py
# Run tests
pytest
```

Finally, start the backend development server:
```bash
# Ensure venv is active
uvicorn app.main:app --reload --port 8000
```
The API documentation will be available at `http://localhost:8000/docs` (Swagger UI).

### Step 3: Run Frontend
Open a new terminal window, navigate to the `frontend` folder, and start the Next.js development server:
```bash
cd frontend
npm install
npm run dev
```
Open your browser and navigate to `http://localhost:3000`.

---

## 📋 Status & Review Checklists

### Core Features (Done)
- [x] **Transactions Table**: Renders 10,000 transactions smoothly using server-side pagination (offset-based).
- [x] **Zero Table Libraries**: Hand-built custom table using pure CSS, fully responsive down to 360px (mobile views hide less critical columns).
- [x] **Search & Sort**: Real-time searching on merchant name with 300ms debounce. Interactive sorting by transaction date and amount (ASC/DESC).
- [x] **Filters**: Combinable filtering by category, date range, amount range, and payment status.
- [x] **Detail Modal/Drawer**: Clicking any transaction row opens a detailed dialog with focus-trap and Escape key closing.
- [x] **Spend Analytics**: Interlocking charts showing spend by category (Pie chart) and monthly trends (Bar chart). Clicking a category slice filters the table.
- [x] **Two-Way Cross-Filtering**: Filtering table items also recalculates and updates the charts dynamically (Server-Side).
- [x] **Rewards Flow**: Clear display of reward coin balance (seeded with 5,000 coins). Grid layout of redeemable vouchers. Select-and-confirm redemption modal with balance checking, database transaction protection, and rollback on failure.
- [x] **Bill Payment Simulator**: Simulate paying a credit card bill to earn coins (1 coin per ₹100, capped at 1,000 coins per transaction) which adds a transaction to the history and updates coin balance.
- [x] **Unit Testing**: Pytest suite checking all endpoints, redemption transaction logic, coin earning caps, and database constraints.

### Nice to Have / Extras (Done)
- [x] **Optimistic UI Updates**: Balance updates instantly on redemptions with clean rollback if database network failure occurs.
- [x] **SQLite Fallback**: Developers can run and check everything immediately without needing PostgreSQL server configuration.
- [x] **Database Constraints**: Clean schema using SQLAlchemy with indexes on queried parameters for fast execution.

### Known Issues
- If running without a backend API (or if the backend is down), the dashboard will display a clear connection error modal letting the user retry. Ensure port `8000` is free before running the backend.
- Recharts may display minor warnings in the browser console regarding default viewport width during hydration; this is a known SSR behavior and does not affect the dashboard's user interaction.
