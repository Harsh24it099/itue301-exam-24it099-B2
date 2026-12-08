# MediSlot Clinic Appointment Booking System

Full-stack clinic appointment booking system built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**.

---

## Project Structure

- `backend/` — Express REST API (`/api/v1`), Mongoose models, JWT auth, `node-cache`, and Node.js `EventEmitter` reminders
- `frontend/` — React + Vite SPA with `AuthContext`, protected routes, lazy-loaded `DoctorPanel`, and client-side filtering
- `MediSlot.postman_collection.json` — Postman collection covering all `/api/v1` endpoints

---

## MongoDB Setup

1. Create a MongoDB Atlas cluster (or run a local `mongod` instance).
2. In Atlas, ensure your database user has read/write permissions and your current IP address is added under **Network Access**.
3. Copy `backend/.env.example` to `backend/.env` and set:
   - `MONGO_URI` — your MongoDB connection string (ending with `/medislot`)
   - `JWT_SECRET` — a strong secret string for signing JWT tokens
   - `PORT` — `5000`

---

## Running the Project

### 1. Backend (`/backend`)

```bash
cd backend
npm install
node seed.js
npm start
```

- Starts the Express API on `http://localhost:5000` (or `PORT` from `.env`).
- `node seed.js` seeds 3 doctors (1 unavailable) and a doctor login account: `doctor@medislot.com` / `Doctor@123`.

### 2. Frontend (`/frontend`)

Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api/v1`), then run:

```bash
cd frontend
npm install
npm run dev
```

- Opens the Vite dev server at `http://localhost:5173`.

---

## Richardson Maturity Model

**Level: Level 2 (HTTP Verbs + Resource URIs + Status Codes)**

MediSlot exposes noun-based resource URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) paired with distinct HTTP methods (`GET`, `POST`, `PATCH`) rather than tunneling actions through a single `POST` endpoint. It also returns semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

---

## Frontend Bundle Size Evidence (`npm run build`)

| Build Mode | Main JS Bundle | DoctorPanel Chunk | Total JS |
| --- | --- | --- | --- |
| Static `DoctorPanel` import | `dist/assets/index-B4kWbsfp.js` — **173.98 kB** (gzip: 56.29 kB) | Included in main bundle | **173.98 kB** |
| `React.lazy` + `Suspense` | `dist/assets/index-DC15FJvy.js` — **174.94 kB** (gzip: 56.76 kB) | `dist/assets/DoctorPanel-B-FIVOYJ.js` — **0.31 kB** (gzip: 0.23 kB) | **175.25 kB** |

*(With `React.lazy`, `DoctorPanel` is split into its own chunk so patient browsers only download it when navigating to `/doctor`; Vite's tiny dynamic-import preload helper accounts for the ~1 kB overhead on the main chunk.)*

---

## Cache Timing Benchmark (`GET /api/v1/doctors`)

Measure 3 cache `MISS` requests (first request after server start or `PATCH /doctors/:id`) and 3 cache `HIT` requests using Postman or `curl`, checking the `X-Cache` response header:

| Request # | `X-Cache: MISS` Time (ms) | `X-Cache: HIT` Time (ms) |
| --- | --- | --- |
| 1 | `___ ms` | `___ ms` |
| 2 | `___ ms` | `___ ms` |
| 3 | `___ ms` | `___ ms` |
| **Average** | **`___ ms`** | **`___ ms`** |

Cache `HIT` responses are significantly faster than `MISS` responses because they read directly from in-memory `node-cache` instead of executing a network round-trip and query against MongoDB.

---

## Horizontal Scaling Analysis

When scaling MediSlot horizontally behind a load balancer, all API servers must remain **stateless** so any instance can handle any request interchangeably. Currently, `node-cache` stores `doctors:all` per-process, which causes stale reads across instances after `PATCH /doctors/:id`; replacing it with a shared **Redis** cache keeps cache state and invalidation consistent across all nodes. Similarly, the in-process `EventEmitter` loses `appointment-booked` events if an instance restarts or offloads work, so it should be replaced with a durable external message queue such as **RabbitMQ, BullMQ, or Amazon SQS** consumed by separate worker processes. Finally, the application-level slot-clash `findOne` check-then-insert creates a race condition across concurrent instances, which must be solved in the database via a **unique partial index** on `{ doctorId, date, timeSlot }` (where `status !== 'cancelled'`) and handling MongoDB error `E11000` as HTTP `409 Conflict`.
