# SwiftParcel Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks (CHARUSAT)  
**Roll Number:** D25IT137  
**Set:** A

SwiftParcel is a MERN-stack courier booking and tracking platform replacing manual phone bookings and spreadsheet tracking. Customers can register, log in, book parcels with live charge estimation, track parcel statuses, and cancel booked parcels. Delivery agents can update parcel statuses sequentially and toggle hub operational availability.

---

## Technology Stack

- **Frontend:** React 18, Vite, JavaScript (JSX), React Router DOM, React Context API (`useState`, `useEffect`, `useContext`), `React.lazy` & `Suspense`, Fetch API, Plain CSS
- **Backend:** Node.js, Express.js, MongoDB with Mongoose, `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `EventEmitter`, `dotenv`, `cors`

---

## Project Structure

```text
frontend/
  src/
    components/       # NavBar.jsx, ParcelCard.jsx, ProtectedRoute.jsx
    pages/            # LoginPage.jsx, BookParcelPage.jsx, MyParcelsPage.jsx, AgentPanel.jsx
    context/          # AuthContext.jsx
    services/         # api.js
    App.jsx, main.jsx, index.css
  index.html, vite.config.js, package.json, .env.example

backend/
  config/             # db.js, cache.js
  models/             # Customer.js, Hub.js, Parcel.js
  controllers/        # authController.js, hubController.js, parcelController.js
  routes/             # authRoutes.js, hubRoutes.js, parcelRoutes.js
  middleware/         # requestLogger.js, authGuard.js, authorize.js, validateParcel.js, notFound.js, errorHandler.js
  events/             # parcelEvents.js
  listeners/          # notificationListener.js
  scripts/            # seed.js
  utils/              # calculateCharge.js
  server.js, package.json, .env.example

postman/
  SwiftParcel.postman_collection.json
```

---

## Required Environment Variables

Create `backend/.env` (from `backend/.env.example`):

```env
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=replace_with_your_secret
PORT=5000
```

Create `frontend/.env` (from `frontend/.env.example`):

```env
VITE_API_URL=http://localhost:5000/api/v1
```

> **Note (macOS port 5000):** If macOS Control Center (AirPlay Receiver) occupies port `5000`, set `PORT=5001` in `backend/.env` and `VITE_API_URL=http://localhost:5001/api/v1` in `frontend/.env` (the local demonstration instance runs on port `5001`).

---

## MongoDB Configuration & Seed Script

1. Start a local MongoDB instance (default `mongodb://127.0.0.1:27017/swiftparcel`) or set `MONGO_URI` in `backend/.env` to your MongoDB Atlas connection string.
2. Run the repeatable seed script to insert the three initial hubs (Anand, Ahmedabad, Vadodara) and demo accounts without deleting existing records:

```bash
cd backend
npm run seed
```

Seeded demo accounts:
- **Customer:** `customer@swiftparcel.local` / `Password@123`
- **Agent:** `agent@swiftparcel.local` / `Password@123`

---

## Installation & Run Commands

Install dependencies (if not already installed):

```bash
cd backend && npm install
cd ../frontend && npm install
```

Start the backend server:

```bash
cd backend
npm start
# or: node server.js
```

Start the frontend development server:

```bash
cd frontend
npm run dev
```

Build the frontend for production:

```bash
cd frontend
npm run build
```

---

## API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Status Codes | Description |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | `201`, `400`, `409` | Register a new customer (forces `role: customer`) |
| `POST` | `/api/v1/auth/login` | Public | `200`, `400`, `401` | Authenticate user and return 1-hour JWT |
| `GET` | `/api/v1/hubs` | Public | `200` | List all hubs (cached 60s via `node-cache`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | `200`, `400`, `401`, `403`, `404` | Toggle hub `isOperational` and invalidate cache |
| `POST` | `/api/v1/parcels` | Customer | `201`, `400`, `401`, `403` | Book a parcel (server-calculated charge + async event) |
| `GET` | `/api/v1/parcels/my` | Customer | `200`, `401`, `403` | List logged-in customer's parcels newest first |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner only | `200`, `400`, `401`, `403`, `404` | Atomically cancel a `booked` parcel |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | `200`, `400`, `401`, `403`, `404`, `409` | Atomically advance parcel status along `FLOW` (accepts MongoDB `_id` or `SP` `trackingId`) |

### Richardson Maturity Model Level 2

SwiftParcel's REST API reaches **Richardson Maturity Model Level 2** because it exposes resource-oriented URIs (`/hubs`, `/parcels`), uses standard HTTP methods (`GET`, `POST`, `PATCH`) according to their semantics, and returns meaningful HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not include hypermedia controls (HATEOAS links) in responses, which would be required for Level 3.

---

## Postman Collection

Import `postman/SwiftParcel.postman_collection.json` into Postman. The collection uses collection variables (`baseUrl`, `customerToken`, `agentToken`, `hubId`, `parcelId`) and automatically extracts JWT tokens and IDs via test scripts, covering all positive and negative test cases.

To execute the full automated API test suite from the terminal against the running backend:

```bash
cd backend
npm run test:api
```

---

## Lazy Loading Bundle-Size Measurements

Measured via `cd frontend && npm run build` (Vite 5.4.21):

| Configuration | Main JS filename | Size (kB) |
|---|---|---|
| Before lazy loading | `index-DSwahl16.js` | 176.03 kB (gzip: 56.76 kB) |
| After lazy loading | `index-DYgRHd3q.js` | 174.82 kB (gzip: 56.79 kB) |

After converting `AgentPanel` to `React.lazy(() => import('./pages/AgentPanel'))`, Vite generated a separate lazy chunk: `dist/assets/AgentPanel-BFEU1Rcf.js` (**2.50 kB**, gzip: 1.08 kB), which downloads only when an authenticated agent navigates to `/agent`.

---

## Cache Performance Measurements (`GET /api/v1/hubs`)

Measured against the running backend connected to MongoDB Atlas (with `PATCH /api/v1/hubs/:id` cache invalidation between trials):

| Trial | MISS (ms) | HIT (ms) |
|---|---|---|
| 1 | 29.20 | 0.76 |
| 2 | 59.11 | 1.07 |
| 3 | 29.77 | 1.74 |
| Average | 39.36 | 1.19 |

**Interpretation:** Serving `GET /api/v1/hubs` from in-memory `node-cache` (`X-Cache: HIT`, average **1.19 ms**) is ~33x faster than a database-backed `MISS` (average **39.36 ms**) because it eliminates the MongoDB Atlas network round-trip and query serialization.

---

## API Test Results (Newman)

Executed `postman/SwiftParcel.postman_collection.json` via Newman against the running backend (`http://localhost:5001/api/v1`, connected to MongoDB Atlas):

- **Requests executed:** 33 / 33
- **Assertions passed:** 46 / 46 (0 failed)
- **Verified status codes:** `200`, `201`, `400`, `401`, `403`, `404`, `409`
- **Verified business rules:** 2 kg express parcel charge = ₹135 (manipulated client charge ignored), `X-Cache: MISS` → `HIT` → invalidation → `MISS`, sequential status flow enforcement, atomic owner-only cancellation, and non-blocking `201` response before `[NOTIFY] done`.

---

## Notification Processing

After `POST /api/v1/parcels` saves the parcel to MongoDB, `parcelController.js` emits `'parcel-booked'` on the shared `ParcelEventEmitter` instance (`backend/events/parcelEvents.js`) with `{ trackingId, destinationCity, customerEmail }` and immediately returns HTTP `201`. The listener registered at startup (`backend/listeners/notificationListener.js`) executes a non-blocking 2-second `setTimeout` simulating an SMS dispatch, logging `[NOTIFY] start <timestamp>` and `[NOTIFY] done <timestamp>` after `requestLogger` has already logged the `201` response:

```text
[NOTIFY] start 2026-12-08T08:34:09.847Z | trackingId=SP17967188495848152 destination=Surat email=testcustomer1@example.com
[POST] [/api/v1/parcels] [201] [395.82 ms]
...
[NOTIFY] done 2026-12-08T08:34:11.847Z | trackingId=SP17967188495848152
```

---

## Scaling Analysis

If SwiftParcel runs three backend instances behind a load balancer, each instance maintains its own isolated `node-cache` in memory, causing stale or inconsistent hub data across instances when one instance processes a `PATCH /hubs/:id` invalidation. Similarly, `EventEmitter` events remain local to the originating Node.js process and will be lost if that instance crashes before the 2-second notification completes. Replacing `node-cache` with a shared **Redis** cache and replacing in-process `EventEmitter` with a durable message queue such as **RabbitMQ** or **BullMQ** keeps API instances stateless and enables reliable horizontal scaling.

---

## Troubleshooting

- **MongoDB Atlas SSL / IP Access Error (`SSL alert number 80`):** Add your current public IP address (or `0.0.0.0/0` temporarily) under **MongoDB Atlas → Security → Network Access → IP Access List**, and confirm the database user has read/write permissions.
- **Port `5000` Conflict on macOS (`EADDRINUSE :::5000`):** macOS Control Center (AirPlay Receiver) binds port `5000` by default. Either disable AirPlay Receiver in System Settings or configure `PORT=5001` in `backend/.env` and `VITE_API_URL=http://localhost:5001/api/v1` in `frontend/.env`.
- **JWT Authentication Errors (`401 Unauthorized`):** Ensure requests include `Authorization: Bearer <token>`, verify the token has not expired (1-hour TTL), and confirm `JWT_SECRET` in `backend/.env` did not change after the token was issued.
- **Database Seeding Issues:** `npm run seed` is idempotent and skips existing hubs/users without deleting data; if demo logins fail, confirm `MONGO_URI` points to the `swiftparcel` database and re-run `cd backend && npm run seed`.
