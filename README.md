# Painter Booking

A full‑stack demo application for matching **customers** with available **painters**, featuring:

- 🧭 **Smart matching**: when a customer requests a time window, the API assigns an available painter or suggests the **closest alternative slot**.
- 🗓️ **Availability management**: painters can publish availability windows.
- 🔐 **Token‑based auth (demo)**: lightweight login by name + role (painter/customer) returns a session token used in `Authorization: Bearer ...` headers.
- 🎨 **Polished React UI** with TailwindCSS and subtle animations (Framer Motion).
- 💾 **SQLite + Sequelize** out of the box (no external DB required).

> This README was generated on **2025-09-01** from the uploaded project structure to be ready-to-run.
>
> If something differs from your local copy, use this as a starting point and tweak as needed.

---

## Tech Stack

**Backend**
- Node.js + Express
- Sequelize ORM (SQLite by default)
- dotenv, cors, morgan

**Frontend**
- React 18 + Vite
- TailwindCSS 3
- Framer Motion
- Axios

---

## Project Structure

```
painter-booking/
├── README.md
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── README.md
│   └── src/
│       ├── dbInit.js
│       ├── index.js
│       ├── models/
│       │   └── index.js
│       ├── routes/
│       │   ├── auth.js
│       │   ├── availability.js
│       │   └── bookings.js
│       └── services/
│           └── matching.js
└── client/
    ├── package.json
    ├── index.html
    ├── postcss.config.js
    ├── tailwind.config.js
    └── src/
        ├── api.js
        ├── index.css
        ├── main.jsx
        ├── App.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   └── Scene.jsx
        └── pages/
            ├── Login.jsx
            ├── PainterDashboard.jsx
            └── CustomerDashboard.jsx
```

Key parts:
- `server/src/models/index.js` — Sequelize models (`User`, `Availability`, `Booking`) and associations.
- `server/src/routes/auth.js` — demo login (returns a token).
- `server/src/routes/availability.js` — painters create/list availability.
- `server/src/routes/bookings.js` — customers request bookings; includes auto‑matching.
- `server/src/services/matching.js` — matching logic (find best painter, suggest closest slot, consume availability).
- `client/` — React app (Vite), Tailwind config, and pages:
  - `Login.jsx`, `PainterDashboard.jsx`, `CustomerDashboard.jsx`
  - shared components: `Navbar.jsx`, `Scene.jsx`

---

## Getting Started

### 1) Prerequisites
- Node.js 18+ and npm (or pnpm/yarn if you prefer)
- No external database required (SQLite file is used by default)

### 2) Backend (API)

```bash
cd server
cp .env.example .env
npm install
# Initialize tables and seed demo users/availability (see below)
npm run db:sync
# or fully reset and reseed:
# npm run db:reset

# Start the API
npm run dev
# API will run at http://localhost:4000 by default (or PORT in .env)
```

**Environment variables** (`server/.env`):
```
DB_STORAGE=./data.sqlite
PORT=4000
```

Useful scripts (from `server/package.json`):
- `npm run dev` — start API in dev mode
- `npm run db:sync` — create tables if missing and seed demo data if empty
- `npm run db:reset` — drop & recreate schema, then reseed

**Seeded demo users** (from `dbInit.js`):
- Painters: **“Best Painter”**, **“Pro Painter”**
- Customers: **“Alice”**, **“Bob”**

> After `db:sync` or `db:reset`, some availability windows are created for the demo painters so you can book immediately.

### 3) Frontend (Web)

```bash
# From repo root
cd client
npm install

# point the web app to your API (if different from default)
# Create client/.env and add:
# VITE_API_BASE=http://localhost:4000

npx vite --host --port=3000
# Vite dev server starts (usually http://localhost:5173)
```

---

## How It Works (High Level)

1. **Login**: user posts `{ name, role }` to `/auth/login`. The server returns a `token` and basic user info.
2. **Painter** publishes availability windows (`startTime`, `endTime`) under `/availability`.
3. **Customer** sends a booking request (`startTime`, `endTime`) to `/booking-request`.
4. The server:
   - finds a painter that fully covers the requested window,
   - **creates a booking** and **consumes** that availability segment, or
   - if none available, **suggests the closest alternative window**.
5. Both roles can query **their bookings** at `/bookings/me`.

---

## API Reference

> All endpoints (except `/auth/login`) require `Authorization: Bearer <token>`

### `POST /auth/login`
Login (demo) by **name** and **role**.

**Body**
```json
{ "name": "Alice", "role": "customer" }
```
or
```json
{ "name": "Best Painter", "role": "painter" }
```

**Response**
```json
{
  "token": "<uuid>",
  "user": { "id": "...", "name": "Alice", "role": "customer" }
}
```

---

### `POST /availability` (Painter only)
Create an availability window for the authenticated painter.

**Body**
```json
{
  "startTime": "2025-09-01T10:00:00.000Z",
  "endTime":   "2025-09-01T13:00:00.000Z"
}
```

**Response**
```json
{
  "id": "...",
  "painterId": "...",
  "startTime": "2025-09-01T10:00:00.000Z",
  "endTime":   "2025-09-01T13:00:00.000Z"
}
```

**Notes**
- Validates that the range is non-empty and at least a few minutes long.
- Rejects ranges overlapping existing **bookings** for that painter.

---

### `GET /availability/me` (Painter only)
List your availability windows.

**Response**
```json
[
  { "id": "...", "startTime": "...", "endTime": "..." }
]
```

---

### `POST /booking-request` (Customer only)
Request a booking. The backend matches you to an available painter or suggests the closest alternative.

**Body**
```json
{
  "startTime": "2025-09-02T09:00:00.000Z",
  "endTime":   "2025-09-02T11:00:00.000Z"
}
```

**Success Response**
```json
{
  "bookingId": "...",
  "painter": { "id": "...", "name": "Best Painter" },
  "startTime": "2025-09-02T09:00:00.000Z",
  "endTime":   "2025-09-02T11:00:00.000Z",
  "status": "confirmed"
}
```

**No Exact Availability → Suggestion**
```json
{
  "error": "No painters are available for the requested time slot.",
  "suggestedSlot": {
    "painter": { "id": "...", "name": "Pro Painter" },
    "startTime": "2025-09-02T12:00:00.000Z",
    "endTime":   "2025-09-02T14:00:00.000Z"
  }
}
```

---

### `GET /bookings/me`
- If **painter**: returns your assigned bookings.
- If **customer**: returns your bookings, including painter names.

**Response (customer)**
```json
[
  {
    "id": "...",
    "painterName": "Best Painter",
    "startTime": "...",
    "endTime": "...",
    "status": "confirmed"
  }
]
```

---

## Quick Start (cURL)

```bash
# 1) Login as customer (Alice)
curl -sX POST http://localhost:4000/auth/login   -H 'Content-Type: application/json'   -d '{"name":"Alice","role":"customer"}'

# Save token to shell var (replace with your token)
TOKEN="<paste-token>"

# 2) Ask for a booking
curl -sX POST http://localhost:4000/booking-request   -H "Authorization: Bearer $TOKEN"   -H "Content-Type: application/json"   -d '{"startTime":"2025-09-02T09:00:00.000Z","endTime":"2025-09-02T11:00:00.000Z"}'

# 3) List my bookings
curl -s http://localhost:4000/bookings/me   -H "Authorization: Bearer $TOKEN"
```

Painter flow (add availability):
```bash
# Login as painter
PTOKEN="$(curl -sX POST http://localhost:4000/auth/login   -H 'Content-Type: application/json'   -d '{"name":"Best Painter","role":"painter"}' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"

# Create an availability window
curl -sX POST http://localhost:4000/availability   -H "Authorization: Bearer $PTOKEN"   -H "Content-Type: application/json"   -d '{"startTime":"2025-09-03T10:00:00.000Z","endTime":"2025-09-03T13:00:00.000Z"}'
```

---

## Frontend Notes

- Configure `VITE_API_BASE` in `client/.env` if your API isn’t on `http://localhost:4000`.
- UI includes a **Login** screen, **Painter Dashboard** (manage availability & assigned bookings), and **Customer Dashboard** (request bookings & see upcoming bookings).
- TailwindCSS utilities and small reusable classes are defined in `client/src/index.css` (`.btn`, `.card`, `.input`, etc.).

---

## Troubleshooting

- **API won’t start** → Ensure Node 18+, run `npm install`, check `.env`, then `npm run db:sync`.
- **Database locked / corrupted** → stop the server and delete your local `data.sqlite` (path from `DB_STORAGE`), then `npm run db:reset`.
- **CORS errors from the browser** → verify `VITE_API_BASE` and that the API is listening; CORS is enabled in the server.
- **Cannot book / always suggesting** → make sure at least one painter has an availability window fully covering the requested time range.

---

## Scripts & Commands

**Server**
- `npm run dev` — start API
- `npm run db:sync` — create tables and seed if empty
- `npm run db:reset` — drop tables, recreate, and reseed

**Client**
- `npm run dev` — start Vite dev server
- `npm run build` — build production bundle
- `npm run preview` — preview production build

---

## Roadmap Ideas

- Real authentication (passwords / OAuth / JWT)
- Calendar UI for availability & bookings
- Timezone awareness and locale formatting
- Email/SMS notifications & reminders
- Admin dashboard
- Dockerize for one‑command spin‑up

---

## License

Add a license of your choice (e.g., MIT) at the repository root.
