# Smart Expense Tracker Web App

A full-stack personal finance portfolio project built with React, Vite, Tailwind CSS, Express, Prisma, SQLite and JWT.

## Requirements
- Node.js 20 LTS or newer (Node 22 LTS recommended)
- npm (included with Node.js)
- VS Code (recommended)

No PostgreSQL or Docker setup is required. SQLite stores the database locally in `apps/api/prisma/dev.db`.

## Quick start (Windows PowerShell)

1. Extract this ZIP.
2. Open the extracted `Smart-Expense-Tracker-Web-App` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run:

```powershell
cd apps/api
npm install
Copy-Item .env.example .env
npx prisma generate
npx prisma db push
npm run seed
npm run dev
```

Keep this terminal running. Open a **second** VS Code terminal and run:

```powershell
cd apps/web
npm install
Copy-Item .env.example .env
npm run dev
```

Open the URL printed by Vite, normally http://localhost:5173.

## Demo login
- Email: `demo@example.com`
- Password: `Demo@123`

You can also register your own account from the app.

## Useful URLs
- Web app: http://localhost:5173
- API health: http://localhost:3001/health
- API base: http://localhost:3001

## Features
- JWT registration/login and password hashing
- Dashboard with income, expense, savings and recent activity
- Manual income/expense entry
- Keyword-based category suggestions
- Transaction search and filtering
- Monthly and weekly budgets with progress
- CSV transaction import (date, description, amount, type, currency)
- Receipt OCR demonstration stub (returns sample extracted lines; not real OCR)
- INR/USD transaction support with a clearly marked demo conversion rate
- Recurring rules and a "Run due rules" action
- Monthly reports and charts
- PWA manifest and service worker shell caching

## CSV format
Use a CSV with these columns (case-insensitive): `date,description,amount,type,currency`.
Example:

```csv
date,description,amount,type,currency
2026-12-01,Swiggy order,320,EXPENSE,INR
2026-12-02,Salary,25000,INCOME,INR
2026-12-03,Uber ride,180,EXPENSE,INR
```

## Project structure

```text
Smart-Expense-Tracker-Web-App/
├── apps/
│   ├── api/
│   │   ├── prisma/schema.prisma
│   │   └── src/
│   └── web/
│       ├── public/
│       └── src/
├── .gitignore
└── README.md
```

## Notes and limitations
- SQLite is used instead of PostgreSQL to make the project fast to run locally. The data model can be migrated to PostgreSQL later.
- The OCR endpoint is a stub only; it does not perform actual optical character recognition.
- Currency conversion uses a demo USD→INR rate of 83.0. It is not a live exchange-rate feed.
- Recurring rules are processed by a daily scheduler and can also be triggered manually from the UI. Keep the API server running for scheduled processing.
- This is a learning/portfolio project, not a regulated financial service. Do not upload real bank credentials or sensitive financial documents.
