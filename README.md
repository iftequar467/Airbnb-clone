# StayNest — Full Stack Airbnb Clone

**Student:** iftequar467 | **Domain:** Full Stack  
**Live link:** https://airbnb-clone-silk-alpha.vercel.app/ (Backend: https://server-vtyk.vercel.app/)  
**Repository:** https://github.com/iftequar467/Airbnb-clone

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
- [x] **Extras:** Wishlists / saved stays (`/wishlists`), Account Profile (`/profile`) with drag-and-drop & click profile picture upload, multi-photo listing upload with cover selector & drag-and-drop, bespoke StayNest logo & favicon, inline review editing plus star-rating & keyword review filtering, printable itemized booking receipts (`@media print`), Host Analytics earnings bar chart + listing Pause/Publish toggle + reservation status filters & CSV export, Web Share / copy-link button, `Recently viewed` carousel (from live API records), map viewport `"Search this area"` bounds filter, scroll-progress bar, View Transitions & anchor-positioned sliding tab underlines, Back-to-Top button, toast countdown bars, Indian Rupee (`₹`) formatting (`en-IN`), Edge CDN caching (`bom1`), OpenAPI 3.0 & Postman collection, and Jest + Supertest integration suite (14 tests).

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
   git clone https://github.com/iftequar467/Airbnb-clone.git
   cd Airbnb-clone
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
- `tests/auth.test.js` — registration, password hashing omission, duplicate `409`, login, `401` protection, Zod `400` validation, `PATCH /api/auth/profile` updates with immutable role, raster avatar data-URI upload & SVG rejection
- `tests/listings.test.js` — host role enforcement (`403`), CRUD lifecycle, ownership guard, regex escaping, invalid ObjectId `400`, missing resource `404`, map `bounds` filtering, hiding paused (`isActive: false`) listings, raster listing photo data-URI upload & SVG rejection
- `tests/bookings.test.js` — server-side pricing calculation, self-booking block, overlapping conflict `409`, adjacent checkout/check-in support, concurrent double-booking prevention via MongoDB transactions, availability search exclusion, cancellation release
- `tests/reviews.test.js` — completed-stay gating, duplicate review `409`, MongoDB rating aggregation and recalculation on delete, wishlist toggle

## Deployment

- **Frontend (Vercel — live):** Deployed from `client/` at [https://airbnb-clone-silk-alpha.vercel.app/](https://airbnb-clone-silk-alpha.vercel.app/) with `VITE_API_BASE_URL` pointing to the backend API ending in `/api`. Deep links on refresh are handled by `client/vercel.json` and `client/public/_redirects`.
- **Backend (Vercel — live):** Deployed from `server/` at [https://server-vtyk.vercel.app/](https://server-vtyk.vercel.app/) in region `bom1` (Mumbai, co-located with MongoDB Atlas) with `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` configured as environment variables.
- **Alternative backend (Render):** Connect the repository, point to `server/render.yaml` (root directory `server`, health check `/api/health`), and set `MONGO_URI` and `CLIENT_URL` in the dashboard.

## 9. Known limitations

- **Image uploads:** Listings accept validated `https://` image URLs rather than multipart binary uploads to cloud object storage (such as Cloudinary or S3).
- **Payments:** Checkout calculates totals server-side and confirms reservations immediately without a live payment gateway (Stripe/Razorpay).
- **Serverless cold starts:** The first API request after an idle period on serverless hosting (or Render free tier) may experience a brief cold-start delay; subsequent requests benefit from cached DB connections and CDN `s-maxage` headers.
