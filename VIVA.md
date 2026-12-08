# SwiftParcel — Viva Preparation Guide

**Student:** Roll No. D25IT137 | **Batch:** A | **Set:** A | **Course:** ITUE301 Advanced Web Development Frameworks

---

## 1. Project Architecture

SwiftParcel follows a decoupled MERN client-server architecture:
- **Frontend (`frontend/`)**: React 18 SPA bundled with Vite, using React Router DOM for client-side routing, React Context API (`AuthContext`) for authentication state, and a centralized `apiRequest` helper (`frontend/src/services/api.js`) over `fetch`.
- **Backend (`backend/`)**: Node.js + Express REST API under `/api/v1` organized into `config/`, `models/`, `middleware/`, `controllers/`, `routes/`, `events/`, `listeners/`, and `utils/`.
- **Database**: MongoDB accessed via Mongoose with explicit collection names (`Customer`, `Hub`, `Parcel`).

---

## 2. React Components, Props, Controlled Inputs & Derived State

- **Components & Props (`ParcelCard.jsx`)**: `ParcelCard` is strictly presentational. It receives 7 exact props: `trackingId`, `destinationCity`, `weightKg`, `serviceType`, `status`, `charge`, and `onCancel`. It maps `status` to a color using `STATUS_COLORS`, renders an `EXPRESS` tag only when `serviceType === 'express'`, and shows the `Cancel` button only when `status === 'booked'`, calling `onCancel(trackingId)` without making any API calls itself.
- **Controlled Inputs (`BookParcelPage.jsx`, `LoginPage.jsx`, `AgentPanel.jsx`)**: Form inputs bind `value` to React `useState` and update via `onChange`, keeping React state as the single source of truth.
- **Derived State**:
  - In `BookParcelPage.jsx`, `estimatedCharge` is computed directly during render from `weightKg` and `serviceType` (`Math.round(50 + 20 * numericWeight)` for `standard`, `Math.round((50 + 20 * numericWeight) * 1.5)` for `express`) instead of duplicating it in a separate `useState`.
  - In `MyParcelsPage.jsx`, `filteredParcels` is derived during render using `parcels.filter(...)` based on `statusFilter`, preserving the full `parcels` array in state without re-fetching.

---

## 3. Hooks, AuthContext & ProtectedRoute

- **`useState`**: Manages form inputs, `parcels`, `loading`, `error`, and `statusFilter`.
- **`useEffect`**: Fetches `GET /api/v1/hubs` on mount in `BookParcelPage` and `AgentPanel`, and fetches `GET /api/v1/parcels/my` on mount in `MyParcelsPage` (resetting `loading` in `finally`).
- **`useContext` & `AuthContext.jsx`**: Stores `{ customer, token, role, login, logout }` in context and persists auth state in `localStorage`. `logout()` clears state and `localStorage` and navigates to `/`.
- **`ProtectedRoute.jsx`**: Checks `token` from `AuthContext`; redirects unauthenticated users to `/`. If `requiredRole="agent"` is passed and `role !== 'agent'`, redirects to `/my-parcels`.

---

## 4. Authentication & Security

- **`bcrypt`**: In `authController.js`, `register` hashes passwords with `bcrypt.hash(password, 10)` and forces `role: 'customer'` (ignoring any client-supplied role). `login` explicitly queries `.select('+password')` and verifies with `bcrypt.compare(password, customer.password)`.
- **JWT (`jsonwebtoken`)**: `login` signs `{ id, role }` with `process.env.JWT_SECRET` and `{ expiresIn: '1h' }`. `authGuard.js` extracts the `Bearer` token, verifies it, and attaches `req.user = { id, role }` (returning `401` if missing/invalid/expired). `authorize(...roles)` returns `403` if `req.user.role` is not permitted.

---

## 5. Express Middleware Pipeline & REST API (Richardson Maturity Model)

`server.js` registers middleware in strict order:
1. `requestLogger.js` (uses `res.on('finish')` and `process.hrtime.bigint()` to log `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`)
2. `cors({ exposedHeaders: ['X-Cache'] })`
3. `express.json()`
4. API routers (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`)
5. `notFound.js` (`404`)
6. `errorHandler.js` (maps `ValidationError` → `400`, duplicate key `11000` → `409`, `CastError` → `400`, unexpected errors → `500`, without exposing stack traces)

**Richardson Maturity Model Level 2**: The API uses resource-oriented URIs (`/hubs`, `/parcels`), proper HTTP verbs (`GET`, `POST`, `PATCH`), and meaningful HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without HATEOAS hypermedia links (which would be Level 3).

---

## 6. Mongoose Schemas, Indexes, Populate, Charge & Atomic Updates

- **Schemas**: `Customer`, `Hub`, and `Parcel` use `{ timestamps: true, collection: '<Name>' }` to prevent automatic pluralization. `Customer.password` has `select: false`. `Hub.pincode` validates `/^\d{6}$/`.
- **Compound Index**: `Parcel` defines `parcelSchema.index({ customerId: 1, createdAt: -1 })` to optimize `GET /api/v1/parcels/my` which filters by `customerId` and sorts newest-first.
- **`populate()`**: `getMyParcels` uses `.populate('originHubId', 'name city')` to resolve hub details without extra client requests.
- **Server-side Charge**: `parcelController.js` calls `calculateCharge(weightKg, serviceType)` on the server and ignores any client-supplied `charge`.
- **Status Transitions**: `updateParcelStatus` enforces `FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered']` so only `nextIndex === currentIndex + 1` is allowed; terminal states (`cancelled`, `delivered`) and skipped/backward transitions return `400`.
- **Atomic Updates**: Both `cancelParcel` (`{ _id, customerId, status: 'booked' }`) and `updateParcelStatus` (`{ _id, status: existingParcel.status }`) use `Parcel.findOneAndUpdate(...)` with a status precondition to prevent race conditions from concurrent updates.

---

## 7. Code Splitting, Caching, Events & Scaling

- **`React.lazy` & `Suspense`**: `App.jsx` lazy-loads `AgentPanel` (`React.lazy(() => import('./pages/AgentPanel'))`) inside `<Suspense fallback={<div>Loading agent tools...</div>}>` and `ProtectedRoute requiredRole="agent"`, splitting agent UI into a separate JS chunk that downloads only when `/agent` is opened.
- **In-memory Caching (`node-cache`)**: `config/cache.js` configures `stdTTL: 60` and key `hubs:all`. `GET /api/v1/hubs` sets `X-Cache: MISS` on DB fetch and `X-Cache: HIT` on cached reads. `PATCH /api/v1/hubs/:id` calls `cache.del('hubs:all')` to invalidate stale data.
- **EventEmitter & Non-blocking Notifications**: `events/parcelEvents.js` exports a singleton `ParcelEventEmitter`. After saving a parcel, `bookParcel` emits `'parcel-booked'` and immediately returns `201`. `listeners/notificationListener.js` (registered once at startup) runs a 2-second `setTimeout` logging `[NOTIFY] start` and `[NOTIFY] done` asynchronously without blocking the HTTP response.
- **Horizontal Scaling**: Running multiple instances behind a load balancer causes per-process `node-cache` inconsistencies and local `EventEmitter` event loss on crash. Production horizontal scaling requires shared Redis for caching and a durable queue (RabbitMQ/BullMQ) for background jobs so API instances remain stateless.

---

## 8. Likely Viva Questions & Short Answers

1. **Why is `password` configured with `select: false` in `Customer.js`?**
   So Mongoose omits the password hash from normal queries by default; `login` explicitly requests it via `.select('+password')`.
2. **Why is `estimatedCharge` not stored in `useState` in `BookParcelPage.jsx`?**
   It is derived state directly computable from `weightKg` and `serviceType` during render, avoiding redundant state and sync bugs.
3. **Why does `validateParcel` run before any database call?**
   To fail fast with `400` on malformed inputs (`destinationCity`, `weightKg`, `serviceType`, `originHubId` format) without wasting DB round trips.
4. **How does `cancelParcel` prevent cancelling a parcel that was just moved to `in-transit` concurrently?**
   It uses `Parcel.findOneAndUpdate({ _id, customerId, status: 'booked' }, { $set: { status: 'cancelled' } })`, which atomically checks `status: 'booked'` at write time.
5. **Why does `POST /api/v1/parcels` return `201` before `[NOTIFY] done`?**
   `parcelEvents.emit('parcel-booked', ...)` triggers the listener synchronously, which schedules `setTimeout(..., 2000)` on Node's timer queue and returns immediately so the HTTP response is not blocked.
6. **What happens if `PATCH /api/v1/hubs/:id` didn't call `cache.del('hubs:all')`?**
   `GET /api/v1/hubs` would continue serving stale `isOperational` flags from `node-cache` until the 60-second TTL expired.
