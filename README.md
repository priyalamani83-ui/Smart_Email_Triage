# Smart Email Triage & Action Board

An AI-powered customer email triage operations dashboard built with **React 19**, **Vite**, **Tailwind CSS**, **TanStack Query**, **React Router**, **Recharts**, and **FastAPI** (SQLite + Server-Sent Events + JWT).

![Smart Email Triage Live Demo](docs/demo.gif)

---

## Key Features

- **JWT Authentication & Interactive Demo Mode**
  - Protected workspace routes (`/`, `/inbox`, `/board`, `/settings`) backed by HS256 JWT tokens (`/api/auth/login`).
  - **One-click Demo Mode** (`/demo` or **"Try Demo Mode"** on `/login`) loaded with realistic customer emails, live 1-second SLA countdowns, and full in-browser state so visitors can explore immediately without logging in.
- **Operations Dashboard & Recharts Analytics**
  - Live KPI cards: **Total Emails**, **Critical Open**, **SLA Breached**, and **Avg Response Time**.
  - Interactive Recharts visualizations: **Volume Over Time** (AreaChart), **Category Split** (BarChart), and **Priority Split** (Donut PieChart).
- **Customer Inbox & Email Detail Drawer**
  - Search, multi-facet filtering (Category, Priority, Unread), sorting, pagination, and **Saved Filters**.
  - Slide-over **Email Detail Drawer** with full email body, AI summary, sentiment, confidence meter, suggested action, **editable AI reply draft** (save/send/copy), **Assign**, **Resolve**, **Snooze**, **Re-triage**, and **"Wrong label?"** feedback.
- **Kanban Action Board + Table View & Live 1s SLA Timers**
  - Drag-and-drop across **New**, **In Progress**, **Waiting**, and **Resolved** columns, plus a **Table View** toggle.
  - Per-ticket **SLA countdown timers** updating every second with color states: **Green** (on track), **Amber** (at risk), and **Red** (breached).
- **Real-Time SSE Stream & Optimistic Updates**
  - Subscribes to `GET /api/events` (Server-Sent Events) for instant updates without refreshing, complete with a **Live** connection indicator and **Critical email toast notifications** with quick-inspect actions.
  - Optimistic updates on drag-and-drop, status changes, and metadata edits with automatic rollback on API failure.
- **UX, Accessibility & Quality**
  - Responsive mobile/tablet/desktop layout, Light/Dark/System theme (`T`), keyboard shortcuts (`?`, `/`, `1–4`, `Esc`), skeleton loaders, friendly error states, global `ErrorBoundary`, ESLint + Prettier, and Vitest + React Testing Library tests.

---

## Screenshots

| Dashboard (Light) | Dashboard (Dark) |
| --- | --- |
| ![Dashboard Light](docs/dashboard.png) | ![Dashboard Dark](docs/dashboard-dark.png) |

| Kanban Action Board & Live SLA Timers | AI Email Detail Drawer |
| --- | --- |
| ![Action Board](docs/board.png) | ![Email Detail Drawer](docs/drawer.png) |

| JWT Login & Demo Mode | Live Critical Toast (SSE) |
| --- | --- |
| ![Login Page](docs/login.png) | ![Live Toast](docs/live-toast.png) |

---

## Project Structure

```text
Smart_Email_Triage/
├── backend/
│   ├── main.py              # FastAPI app, SQLite migration, SSE /api/events, /api/metrics, /api/reset
│   ├── database.py          # SQLAlchemy engine & session dependency
│   ├── models.py            # Email, Ticket, WorkspaceSettings models & Pydantic schemas
│   ├── events.py            # Thread-safe SSE EventBroadcaster
│   ├── services/            # Email triage & AI summary/sentiment/draft analysis
│   └── routes/
│       ├── auth.py          # JWT /api/auth/login & /api/auth/me
│       ├── emails.py        # Email CRUD, retriage, feedback, reply, snooze
│       ├── tickets.py       # Ticket CRUD & SLA due timestamp creation
│       └── settings.py      # Gmail sync status, SLA targets, theme settings
├── frontend/
│   ├── src/
│   │   ├── api/             # VITE_API_URL-configured fetch & SSE clients
│   │   ├── components/      # ActionBoard, EmailInbox, EmailDetailDrawer, DashboardCharts, StatsCards, Layout, etc.
│   │   ├── context/         # AuthContext, ThemeContext, ToastContext, SettingsContext
│   │   ├── hooks/           # TanStack Query hooks, useEventStream, useSlaTimer, useKeyboardShortcuts
│   │   ├── pages/           # LoginPage, DashboardPage, InboxPage, BoardPage, SettingsPage
│   │   ├── test/            # Vitest + React Testing Library test suite
│   │   └── utils/           # constants, sla countdown math, formatters, demoData
│   ├── .env.example
│   ├── eslint.config.js
│   ├── .prettierrc
│   └── vite.config.js
├── vercel.json              # Vercel SPA deployment configuration
├── netlify.toml             # Netlify SPA deployment configuration
└── package.json             # Root helper scripts
```

---

## Local Development

### One Link (Recommended)

Builds the frontend if needed, then serves the UI **and** API from a single
FastAPI process — one link for everything:

```powershell
py app.py            # or simply double-click run.bat
```

Open **http://127.0.0.1:8000** (signs in with the seeded admin account below,
or use **Try Demo Mode**). Useful flags: `--port 8080`, `--rebuild`,
`--host 0.0.0.0`.

Docker (single container, same one-link behaviour):

```powershell
docker build -t smart-email-triage .
docker run --rm -p 8080:8080 -e TRIAGE_JWT_SECRET=<long-random-secret> smart-email-triage
# -> http://localhost:8080
```

### Split Development (Hot Reload)

Useful when actively editing code — Vite dev server + API with auto-reload:

### 1. Start the FastAPI Backend

```powershell
py -m pip install -r backend/requirements.txt
npm run backend
```

Backend runs at `http://127.0.0.1:8000` (Swagger docs at `http://127.0.0.1:8000/docs`).

Local development seeds these database-backed accounts automatically:

| Email | Password | Role |
| --- | --- | --- |
| `admin@triageops.io` | `triage2026` | Admin (can reset workspace data) |
| `demo@triageops.io` | `demo1234` | Analyst |

These known credentials and sample workspace data are **not** seeded in
production unless `TRIAGE_SEED_DEMO_USERS=true` is explicitly set for a
temporary demo deployment. Passwords are stored only as PBKDF2-SHA256 hashes.

Sign-in sets an `httpOnly` JWT cookie (`triage_token`) and deliberately does
not return the JWT in the JSON body. Logout revokes that token server-side.
All data endpoints, `/api/metrics`, and the `/api/events` SSE stream require
authentication; `POST /api/reset` additionally requires an admin. Five failed
sign-ins for the same email + IP within 15 minutes return `429`.

### 2. Start the React Frontend

```powershell
npm --prefix frontend install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api` requests (including `/api/events` SSE) to `http://127.0.0.1:8000`.

### 3. Quality Checks (Lint, Format, Tests, Production Build)

```powershell
npm run lint
npm run test
npm run build
```

---

## Deployment (Vercel / Netlify)

Both [`vercel.json`](vercel.json) and [`netlify.toml`](netlify.toml) are included with SPA route rewrites.

### Environment Variables

Frontend (Vercel/Netlify) — set `VITE_API_URL` when deploying against a hosted FastAPI backend:

| Variable | Example Value | Description |
| --- | --- | --- |
| `VITE_API_URL` | `https://your-fastapi-host.onrender.com/api` | Base URL for all frontend API and SSE requests (defaults to `/api` for Vite proxy). `VITE_*` values are public — never put secrets here. |

Backend (Render/Railway/Fly or your host's env settings; locally copy
`backend\.env.example` to `backend\.env`):

| Variable | Required | Description |
| --- | --- | --- |
| `TRIAGE_JWT_SECRET` | Yes in production (≥32 random chars) | JWT signing secret. The app refuses to start in production without it. |
| `ENVIRONMENT` | No (`development`) | Set to `production` on hosted deploys. |
| `DATABASE_URL` | No (SQLite default) | Postgres URL in production, e.g. `postgresql://…`. |
| `CORS_ORIGINS` | Yes for split-domain deploys | Comma-separated exact frontend origin(s), e.g. `https://your-frontend.example.com`. |
| `TRIAGE_COOKIE_SAMESITE` | No (`lax`) | Use `none` only when frontend/API are on different sites (requires HTTPS). |
| `TRIAGE_SEED_DEMO_USERS` | No (`false` in production) | Set `true` only for a temporary demo deployment; never leave enabled for real data. |

---

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `/` | Focus global search |
| `1` – `4` | Navigate Dashboard / Inbox / Board / Settings |
| `T` | Toggle Light / Dark theme |
| `?` | Show keyboard shortcuts modal |
| `Esc` | Close open drawer or modal |
