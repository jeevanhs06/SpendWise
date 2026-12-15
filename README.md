# SpendWise — Personal Monthly Expenditure Tracker & Smart Payment Reminders

SpendWise is a full-stack personal finance application built with React (Vite + Tailwind CSS + Recharts), Node.js + Express, Prisma ORM, and JWT authentication.

## Project Structure

```text
spendwise/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── api/             # Fetch wrapper with auto token refresh
│       ├── components/      # AppLayout, ProtectedRoute, Modals, ConfirmDialog
│       ├── context/         # AuthContext, ThemeContext, ToastContext
│       ├── pages/           # Login, Register, Dashboard, Transactions, Bills, Budgets, Reports, Notifications, Settings
│       ├── utils/           # Currency formatting
│       └── validators/      # Client-side Zod schemas
└── server/                  # Node.js + Express + Prisma backend
    ├── .env.example
    ├── prisma/
    │   ├── schema.prisma    # Database schema (SQLite local dev / PostgreSQL prod)
    │   └── seed.js          # Demo user & sample data
    ├── src/
    │   ├── config/          # env & Prisma client
    │   ├── controllers/     # Route handlers
    │   ├── jobs/            # node-cron daily reminder scheduler
    │   ├── middleware/      # auth, validate, rateLimit, errorHandler
    │   ├── routes/          # RESTful /api routes
    │   ├── services/        # Business logic (auth, bills, budgets, reminders, reports, etc.)
    │   ├── utils/           # JWT helpers, defaults, AppError
    │   └── validators/      # Server-side Zod schemas
    └── tests/               # Unit tests (node --test)
```

## Setup & Run Locally

### 1. Backend
```bash
cd server
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```
The API runs on `http://localhost:5000`.
Demo account from seed: `demo@spendwise.app` / `DemoPass123!`.

### 2. Frontend
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
The app runs on `http://localhost:5173` (proxies `/api` to `http://localhost:5000`).

### 3. Run Unit Tests
```bash
cd server
npm test
```

## Deployment Notes

### Backend (Render or Railway)
1. Provision a PostgreSQL database and copy its `DATABASE_URL`.
2. In `server/prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"` and run `npx prisma migrate deploy`.
3. Set environment variables on Render/Railway:
   - `NODE_ENV=production`
   - `DATABASE_URL=<postgres-connection-string>`
   - `CLIENT_URL=https://your-frontend.vercel.app`
   - `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (strong random strings)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
4. Start command: `npm start`.

### Frontend (Vercel or Netlify)
1. Set root directory to `client`.
2. Build command: `npm run build`, output directory: `dist`.
3. Set `VITE_API_URL=https://your-backend.onrender.com/api`.

## CI/CD Pipeline (GitHub Actions)

- **CI (`.github/workflows/ci.yml`)**: Runs on every push and PR to `main`. Validates the Prisma schema, runs server unit tests (`npm test`), and builds the Vite frontend (`npm run build`).
- **GitHub Pages (`.github/workflows/pages.yml`)**: Automatically builds `client/` with `VITE_BASE_PATH=/SpendWise/` and deploys the static frontend to GitHub Pages (`https://jeevanhs06.github.io/SpendWise/`). Enable **Settings → Pages → Source: GitHub Actions** in your repo.
- **CD (`.github/workflows/deploy.yml`)**: Runs automatically after `CI` succeeds on `main` (or manually via `workflow_dispatch`) to deploy the backend to Render and optionally frontend to Vercel.
  - Configure these **GitHub Repository Secrets** under *Settings → Secrets and variables → Actions*:
    - `RENDER_DEPLOY_HOOK_URL` — Render deploy hook URL for `spendwise-api` (configured via `render.yaml`)
    - `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` — Vercel deployment credentials
    - `VITE_API_URL` — Deployed backend API URL (e.g. `https://spendwise-api.onrender.com/api`)
