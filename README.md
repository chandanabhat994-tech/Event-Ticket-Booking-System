# TicketVault — Event Ticket Booking System (TDD Kata)

A full-stack Event Ticket Booking System built using **Test-Driven Development (Red → Green → Refactor)**, clean layered architecture, and modern web technologies.

**Live Demo** : https://event-ticket-booking-system-2jhi.onrender.com

## Tech Stack

- **Backend**: Node.js, TypeScript, Express, file-backed SQLite (`node:sqlite`), JWT (`jsonwebtoken`), `bcryptjs`, Vitest + Supertest
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons

---

## Features

### Backend REST API (`/api`)
- **Authentication**:
  - `POST /api/auth/register` — Register a new user account and receive a JWT
  - `POST /api/auth/login` — Authenticate and receive a JWT
- **Events (Protected)**:
  - `GET /api/events` — List all upcoming events sorted by date
  - `GET /api/events/search` — Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
  - `POST /api/events` — Create event (**Admin only**, enforces unique `event_code`)
  - `PUT /api/events/:id` — Update event (**Admin only**, enforces unique `event_code`)
  - `DELETE /api/events/:id` — Delete event (**Admin only**)
- **Bookings & Seat Management (Protected)**:
  - `POST /api/events/:id/book` — Atomically book whole-number tickets (`>= 1` and `<= seats_available`) for upcoming events only, recording `total_price` and `booked_at`
  - `POST /api/events/:id/add-seats` — Add seats to an event (**Admin only**)
  - `GET /api/bookings/me` — View the logged-in user's bookings
  - `POST /api/bookings/:id/cancel` — Cancel own booking before event start, atomically restoring seats (prevents double cancellation)

### Frontend SPA
- Login & Registration forms with seeded demo quick-fill buttons
- Upcoming Events Dashboard with multi-criteria search & filter bar
- Live ticket quantity selector and **Book** button (disabled when sold out or past start time)
- **My Bookings** view with status badges and **Cancel** action for eligible bookings
- **Admin Studio** for creating, editing, deleting events and adding seat inventory

---

## Local Setup & Running

### Prerequisites
- Node.js **v22.5+** (tested on **v24.14.1** for built-in `node:sqlite`)
- npm

### 1. Backend Setup
```bash
cd backend
npm install
npm run seed   # Seeds admin@ticketvault.com, demo@ticketvault.com, and sample events
npm run dev    # Starts API on http://localhost:4000
```

**Seeded Accounts**:
- **Admin**: `admin@ticketvault.com` / `Admin@123`
- **User**: `demo@ticketvault.com` / `Demo@123`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173 (proxies /api to :4000)
```

### 3. Docker (Optional)
Run the full stack in a single container with a persistent SQLite volume:
```bash
docker compose up --build
```
The app will be available at `http://localhost:4000` (or deploy the `Dockerfile` directly on Render, Railway, or Fly.io with a volume mounted at `/data`).

---

## Running Tests & Test Report

Run the backend integration test suite (uses isolated temporary file-backed SQLite databases):
```bash
cd backend
npm test
```

Full verbose backend test output is saved in [`TEST_REPORT.txt`](./TEST_REPORT.txt):
- **Backend (`backend/tests/`)**: 3 test files, **23 / 23 tests passing** (`auth.test.ts` — 7, `events.test.ts` — 8, `bookings.test.ts` — 8)
- **Frontend (`frontend/tests/`)**: 2 test files, **3 / 3 component tests passing** (`EventsDashboard.test.tsx` — 2, `MyBookings.test.tsx` — 1)

```bash
cd frontend
npm test
```

---

## Screenshots

### Sign In / Registration
![Sign In](./docs/screenshots/login.png)

### Events Dashboard
![Events Dashboard](./docs/screenshots/dashboard.png)

### Digital E-Ticket Pass
![E-Ticket Pass](./docs/screenshots/e-pass.png)

### My Bookings
![My Bookings](./docs/screenshots/my-bookings.png)

### Admin Studio
![Admin Studio](./docs/screenshots/admin.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google Deepmind AI Coding Assistant)**

### How I Used AI
1. **Architecture & Milestone Planning**: Used Antigravity to design a  plan, SQLite schema (`users`, `events`, `bookings`), and SOLID layered backend structure (Repositories → Services → Routes).
2. **TDD Workflow (Red → Green → Refactor)**: Directed the AI to write Supertest integration tests first for each feature (`auth`, `events`, `bookings`), verify failing test runs, and then implement the minimal repository/service/route code to pass all assertions.
3. **Frontend Implementation**: Used Antigravity to scaffold the React + TypeScript + Tailwind CSS v4 SPA components (`AuthPage`, `EventsDashboard`, `MyBookings`, `AdminPanel`) and typed API client.
4. **Debugging & Verification**: Used AI to diagnose Windows-specific environment issues (e.g., Vitest worker pool `VirtualAlloc` limits and Express 5 `req.params.id` typing in `tsc --noEmit`).

### Reflection on AI Impact
Working with Antigravity accelerated boilerplate setup, test scaffolding, and full-stack integration within a tight 5-hour window while keeping strict TDD discipline. Every commit where AI assisted includes the `Co-authored-by:` trailer, and the raw session transcript is preserved in `prompts/`.
