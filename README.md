# StayNest — Full Stack Airbnb Clone

**Student:** iftequar467 | **Domain:** Full Stack  
**Deployment:** Configured for Vercel/Netlify (`client/vercel.json`, `client/public/_redirects`) and Render (`server/render.yaml`) — see [Deployment](#deployment) to connect your live URLs.  
*(Note: Free Render web services sleep when idle; allow 30–60 seconds for the first API request after deployment.)*

## 1. Overview

StayNest is a full-stack listings and booking platform built around the five-module Airbnb Clone capstone brief. Travelers can search and filter real database-backed stays, explore prices on an interactive OpenStreetMap/Leaflet map, reserve dates with double-booking prevention, save wishlists, and review completed stays. Hosts get a dedicated role-protected dashboard to create, edit, and delete listings and manage incoming guest reservations.

## 2. Tech stack

- **Frontend (`client/`):** React 19, Vite 6.4, Tailwind CSS 4, React Router 7, Axios, Leaflet 1.9 + React-Leaflet 5, React Day Picker 9, date-fns 4, Lucide React
- **Backend (`server/`):** Node.js (v18+), Express 4.21, MongoDB + Mongoose 8.9, JWT (`jsonwebtoken`), `bcryptjs`, Zod validation, Helmet, CORS, `express-rate-limit`, Morgan
- **Testing & Docs:** Jest 29, Supertest 7, `mongodb-memory-server` (replica set for transaction tests), OpenAPI 3.0 (`server/docs/openapi.yaml`), Postman Collection v2.1 (`server/postman_collection.json`)
- **Tooling:** ESLint 9 (zero errors, zero warnings across client and server)

## 3. Features

- [x] **Module 1 — Backend Foundation:** Mongoose schemas for Users, Listings (with GeoJSON `2dsphere` index), Bookings, and Reviews; full CRUD REST APIs; `bcryptjs` password hashing; JWT auth middleware; server-side role enforcement (`guest` vs `host`); central error middleware returning consistent JSON shapes; Zod input validation and `400` handling for invalid ObjectIds.
- [x] **Module 2 — Frontend Listings & Search:** Responsive listing grid connected to live API endpoints; debounced destination search, date availability filtering, guest count selector, horizontal category strip, and modal filters (price range, property type, bedrooms, amenities, sort order); loading skeletons, empty ("No results found") state, and retryable error states.
- [x] **Module 3 — Booking Flow End-to-End:** Sticky reservation widget powered by `react-day-picker` displaying blocked booked ranges from `/api/listings/:id/availability`; half-open interval overlap validation (`[checkIn, checkOut)`); server-side price computation (nightly total, cleaning fee, 12% service fee); atomic MongoDB transaction overlap prevention returning `409 Conflict` on concurrent double-bookings (with in-process lock fallback for standalone MongoDB).
- [x] **Module 4 — Maps, Reviews & Host Dashboard:** Interactive Leaflet + OpenStreetMap split map view on Home (synced hover price-pill markers + listing popups) and embedded location map on Listing Detail; completed-stay-only review system with MongoDB `$group` aggregation updating listing average ratings and 5-category breakdowns; role-based Host Dashboard (`/host`) with KPI cards, listing create/edit/delete modals, active-booking delete protection, and reservation status transitions (`confirmed` → `completed` / `cancelled`).
- [x] **Module 5 — Deployment & Polish:** Separate `client/` and `server/` `.env.example` templates; SPA deep-link rewrites (`client/vercel.json` and `client/public/_redirects`); `server/render.yaml` blueprint; responsive `OptimizedImage` component (`srcset`/`sizes`, lazy loading, `fetchpriority="high"` on LCP images, intrinsic `aspect-ratio` to minimize CLS); semantic HTML landmarks, native `<dialog>` modals, and keyboard focus styling.
- [x] **Extras:** Wishlists / saved stays (`/wishlists`), OpenAPI 3.0 & Postman collection, Jest + Supertest integration suite (10 passing tests covering auth, roles, ObjectId validation, regex escaping, concurrent transaction double-booking, review aggregation, and wishlists).

## 4. Screenshots

![StayNest Home Page](screenshots/home.png)

![Listing Detail & Booking Calendar](screenshots/listing-detail.png)

![Sign In Page](screenshots/login.png)

## 5. Getting started

### Prerequisites
- Node.js `v18+` and npm
- A MongoDB connection string (MongoDB Atlas free tier or local MongoDB)

### Local setup

1. Clone the repository:
   ```bash
   git clone <your-public-repo-url>
   cd staynest-airbnb-clone
   ```
2. Install dependencies for both backend and frontend:
   ```bash
   npm run install:all
   ```
3. Configure environment variables (no secrets are committed):
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
   Fill in `MONGO_URI` and a strong random `JWT_SECRET` in `server/.env`.
4. Seed the database with sample hosts, guests, 12 global listings, bookings, and aggregated reviews:
   ```bash
   npm run seed
   ```
   Seeded demo accounts (also available as quick-fill buttons on `/login`):
   - **Host:** `host@staynest.demo` / `Demo@1234`
   - **Guest:** `guest@staynest.demo` / `Demo@1234` *(includes a completed unreviewed stay in Udaipur so you can test submitting a review immediately)*
5. Start the API server and Vite frontend in separate terminals:
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   Frontend runs on `http://localhost:5173` and backend on `http://localhost:5000`.
6. Build and lint checks:
   ```bash
   npm run lint
   npm run build
   ```

## 6. Environment variables

### Server (`server/.env`)

| Name | What it is |
| --- | --- |
| `NODE_ENV` | Runtime mode (`development`, `production`, or `test`) |
| `PORT` | HTTP port for the Express API (defaults to `5000`) |
| `MONGO_URI` | MongoDB Atlas or local MongoDB connection string |
| `JWT_SECRET` | Secret key used to sign and verify JWT access tokens (32+ chars in production) |
| `JWT_EXPIRES_IN` | Token lifetime (e.g., `7d`) |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS, comma-separated (e.g., `http://localhost:5173`) |

### Client (`client/.env`)

| Name | What it is |
| --- | --- |
| `VITE_API_BASE_URL` | Base URL of the StayNest REST API (e.g., `http://localhost:5000/api`) |
| `VITE_MAP_TILE_URL` | Optional OpenStreetMap tile URL template |
| `VITE_MAP_ATTRIBUTION` | Optional map attribution HTML string |

## 7. API reference

All responses use a consistent JSON envelope: `{ "success": true, "data": ... }` on success and `{ "success": false, "message": "...", "errors": [...] }` on error. Full specs are available in `server/docs/openapi.yaml` and `server/postman_collection.json`.

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | API and MongoDB connection health status |
| `POST` | `/api/auth/register` | No | Register a `guest` or `host` account and return JWT |
| `POST` | `/api/auth/login` | No | Sign in and receive JWT token |
| `GET` | `/api/auth/me` | Bearer | Retrieve current authenticated user profile |
| `PATCH` | `/api/auth/profile` | Bearer | Update `name`, `bio`, or `avatar` (role is immutable) |
| `GET` | `/api/listings` | No | Search, filter (`q`, `category`, `guests`, `minPrice`, `maxPrice`, `amenities`, `checkIn`/`checkOut`, `bounds`), sort, and paginate listings |
| `GET` | `/api/listings/meta` | No | Supported categories, property types, and amenities |
| `GET` | `/api/listings/mine` | Host | Host's listings enriched with booking and revenue metrics |
| `GET` | `/api/listings/:id` | No | Listing detail with populated host profile |
| `GET` | `/api/listings/:id/availability` | No | Booked date ranges for a listing (no guest PII exposed) |
| `POST` | `/api/listings` | Host | Publish a new listing |
| `PATCH` | `/api/listings/:id` | Host (owner) | Update an owned listing |
| `DELETE` | `/api/listings/:id` | Host (owner) | Delete listing (blocked with `409` if active bookings exist) |
| `POST` | `/api/bookings` | Bearer | Create booking with server-side pricing & overlap prevention (`409` on conflict) |
| `GET` | `/api/bookings/mine` | Bearer | Authenticated guest's trips and review eligibility |
| `GET` | `/api/bookings/host` | Host | Incoming reservations and summary stats for host's listings |
| `GET` | `/api/bookings/:id` | Guest/Host | Single booking detail (restricted to booking guest or listing host) |
| `PATCH` | `/api/bookings/:id/status` | Guest/Host | Guest cancels; host confirms, completes, or cancels |
| `GET` | `/api/listings/:id/reviews` | No | Paginated listing reviews and aggregated rating breakdown |
| `POST` | `/api/listings/:id/reviews` | Bearer | Review a completed stay (unique per booking; recalculates listing rating) |
| `PATCH` | `/api/reviews/:id` | Author | Edit own review and recalculate rating aggregation |
| `DELETE` | `/api/reviews/:id` | Author | Delete own review and recalculate rating aggregation |
| `GET` | `/api/wishlists` | Bearer | Fetch current user's saved listings |
| `POST` | `/api/wishlists/:listingId` | Bearer | Toggle a listing in current user's wishlist |
| `DELETE` | `/api/wishlists/:listingId` | Bearer | Remove a listing from current user's wishlist |

## 8. Tests

Run the Jest + Supertest integration test suite (uses an isolated in-memory MongoDB replica set via `mongodb-memory-server`, so no external database is required):

```bash
npm test
```

Test suites cover:
- `tests/auth.test.js` — registration, password hashing omission, duplicate `409`, login, `401` protection, Zod `400` validation
- `tests/listings.test.js` — host role enforcement (`403`), CRUD lifecycle, ownership guard, regex escaping, invalid ObjectId `400`, missing resource `404`
- `tests/bookings.test.js` — server-side pricing calculation, self-booking block, overlapping conflict `409`, adjacent checkout/check-in support, concurrent double-booking prevention via MongoDB transactions, availability search exclusion, cancellation release
- `tests/reviews.test.js` — completed-stay gating, duplicate review `409`, MongoDB rating aggregation and recalculation on delete, wishlist toggle

## Deployment

- **Backend (Render):** Connect the repository, point to `server/render.yaml` (root directory `server`, health check `/api/health`), and set `MONGO_URI` and `CLIENT_URL` in the dashboard.
- **Frontend (Vercel / Netlify):** Set root directory to `client`, configure `VITE_API_BASE_URL` to your deployed API URL ending in `/api`, and deploy. Deep links on refresh are handled by `client/vercel.json` and `client/public/_redirects`.

## 9. Known limitations

- **Live deployment URLs:** Deployment configs (`vercel.json`, `_redirects`, `render.yaml`) are committed and ready, but hosted Render/Vercel URLs have not yet been published by the repository owner.
- **Image uploads:** Listings accept validated `https://` image URLs rather than multipart binary uploads to cloud object storage (such as Cloudinary or S3).
- **Payments:** Checkout calculates totals server-side and confirms reservations immediately without a live payment gateway (Stripe/Razorpay).
- **Render free tier cold starts:** Once deployed on a free Render tier, the first API request after idle periods may take 30–60 seconds to wake.
