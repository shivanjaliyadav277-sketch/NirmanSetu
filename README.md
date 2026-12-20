
# NirmanSetu – A Construction Management & Monitoring Platform

BCA final-year project. NirmanSetu connects **clients, contractors, architects, workers, suppliers, government officers and an admin** on one platform: online project posting, contractor proposals, professional discovery, progress monitoring, messaging and government monitoring.

**Stack:** React (Vite) + React Router + Axios + Lucide icons · Node.js + Express · MySQL (`mysql2`) · JWT + bcrypt

```
nirmansetu/
├── backend/    Express REST API  (routes → controllers → MySQL)
│   ├── database/   schema.sql (24 tables), init.js (setup + seed)
│   ├── src/        config, middleware, controllers, routes, utils
│   └── tests/      phase2.sh  (API test script)
└── frontend/   React app (public website + 7 role dashboards)
```

## 1. Requirements
- Node.js 18 or newer
- MySQL 8 running locally (Mac: `brew install mysql && brew services start mysql`)

## 2. Backend setup
```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
Open `.env` and set:
- `DB_PASSWORD` – your MySQL root password (leave empty if root has no password)
- `JWT_SECRET` – a long random text. Generate one with:
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `PORT` – 5001 by default (macOS uses 5000 for AirPlay). If you change it, change `BACKEND` in `frontend/vite.config.js` too.

Create the database, tables, admin account and categories (safe to run again, never deletes data):
```bash
npm run db:init            # tables + admin + categories
npm run db:seed-demo       # same + demo users and 3 sample projects (for presentations)
npm run dev                # start API on http://localhost:5001
```
Check it: open http://localhost:5001/api/health → `{"status":"ok","database":"connected"}`

## 3. Frontend setup (new terminal)
```bash
cd frontend
npm install
npm run dev                # http://localhost:5173
```
Vite forwards `/api` and `/uploads` to the backend, so no CORS setup is needed in development.
Production build: `npm run build` (output in `frontend/dist`).

## 4. Login details
| Role | Email | Password |
|---|---|---|
| Admin | value of `ADMIN_EMAIL` in `.env` (default `admin@nirmansetu.com`) | value of `ADMIN_PASSWORD` in `.env` |
| Client / Contractor / Architect / Worker / Supplier / Government | `client@demo.com`, `contractor@demo.com`, `architect@demo.com`, `worker@demo.com`, `supplier@demo.com`, `government@demo.com` | `Demo@1234` (demo accounts only – created by `db:seed-demo`) |

New contractors, architects, workers, suppliers and officers register as *unverified*. The admin verifies them under **Manage Users**; only verified professionals appear in "Find Professionals", and government officers need verification to see project data.

## 5. Demo walkthrough (viva)
1. **Client** posts a project (with images) → it appears in *My Projects* as **Pending**.
2. **Contractor** opens *Browse Projects* → *View* → submits a proposal. Project becomes **Proposal Received**.
3. **Client** opens the project (modal) → sees the proposal → **Accept**. Contractor is assigned, other proposals are rejected automatically, status becomes **Approved**.
4. **Contractor** opens *My Projects* → *Update progress* (slider + note). Status becomes **In Progress**; at 100 % it becomes **Completed**.
5. **Client** sees the new progress bar and timeline immediately, plus a notification.
6. **Government officer** monitors the project, records an inspection and generates a printable / CSV monitoring report.
7. **Admin** verifies users, manages projects, complaints, categories and reads website contact messages.
8. **Architect** opens a project → sends a **design proposal**. The **client** accepts it in the project modal → the architect is assigned and can upload **design documents** that the client sees in the same modal.
9. **Contractor** posts a **work opening** (Workforce) → **worker** applies in *Available Work* → contractor accepts → worker starts and completes the work.
10. **Supplier** adds materials and prices → **client/contractor** orders them in *Order Materials* → supplier confirms, ships and delivers (stock reduces on confirm).

## 6. Features by role
| Role | Implemented |
|---|---|
| Public | Home, About, Services, Find Professionals, Projects, Contact (saved in DB), Login, Register |
| Client | Dashboard stats & charts, post project (images), my projects, details modal, accept/reject proposals, cancel/delete, find contractors/architects, messages, notifications, profile |
| Contractor | Dashboard, browse open projects, submit/withdraw proposals, my proposals, accepted/active/completed projects, progress updates, messages, notifications, profile |
| Government | Dashboard, monitor projects (status, budget, progress, contractor), inspection records, monitoring report (print / CSV) |
| Admin | Platform statistics, manage users (verify, activate/deactivate), manage projects, complaints, categories, contact inbox |
| Architect | Dashboard, browse projects, send/withdraw design proposals, assigned projects, design portfolio, upload design documents (shared with the client), my clients, messages, notifications, profile |
| Worker | Dashboard, browse available work, apply / withdraw, my applications, assigned work with status (start, complete), skills & experience, messages, notifications, profile |
| Supplier | Dashboard, add / edit / delete materials, prices & stock, orders and customer requests (confirm, ship, deliver), messages, notifications, profile |
| Client / Contractor (extra) | Order construction materials from suppliers and track the orders; contractors also post work openings and accept workers (Workforce) |

**Future scope:** government approval workflows and safety accountability, payment gateway, e-mail / SMS notifications, mobile app.

## 7. API overview (all under `/api`)
`/auth` (register, login, me) · `/profile` · `/projects` (CRUD, status, images) · `/projects/:id/proposals` · `/proposals/:id/accept|reject|withdraw` · `/proposals/mine` · `/projects/:id/progress` · `/projects/:id/inspections` · `/inspections` · `/government/report` · `/materials` · `/orders` · `/work-openings` · `/work-applications` · `/designs` · `/projects/:id/design-proposals` · `/design-proposals/:id/accept|reject|withdraw` · `/architect/clients` · `/messages` · `/notifications` · `/complaints` · `/dashboard` · `/public/*` (no login) · `/admin/*` (admin only)

Security: bcrypt password hashing, JWT on every protected route, role checks on the server, parameterised SQL queries, input validation, upload type/size limits. Secrets live only in `backend/.env` (never committed, never sent to the browser).

## 8. Testing
With the backend running (and `npm run db:seed-demo` done once):
- `cd backend && bash tests/phase2.sh` – registers users, creates a project, sends/accepts a proposal, updates progress and prints PASS/FAIL for every check.
- `cd backend && bash tests/roles.sh` – checks the supplier (materials, orders), worker (openings, applications) and architect (design proposals, documents) modules, including permission and error cases. It creates its own test data, so it can be run again and again.

## 9. Troubleshooting
| Problem | Fix |
|---|---|
| `EADDRINUSE :::5000` | Another program uses the port (macOS AirPlay). Use `PORT=5001`. |
| `Access denied for user 'root'` | `DB_PASSWORD` in `.env` is wrong. Fresh Homebrew MySQL has no root password – leave it empty. |
| `Could not connect to MySQL: ECONNREFUSED` | MySQL is not running: `brew services start mysql`. |
| Frontend shows "Cannot reach the server" | Backend is not running, or its port differs from `BACKEND` in `frontend/vite.config.js`. |
| `Unknown database 'nirmansetu'` | Run `npm run db:init` in `backend`. 
