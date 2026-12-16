# PawCare

PawCare is a pet grooming and care web application. Visitors can browse grooming and health-care services, create an account, register their pets, book appointments, and manage their profile and bookings. Application data is stored permanently in MongoDB.

This is Phase 2 of the Web Programming project (Fall 2026), Faculty of Computers and Data Science, Alexandria University. Phase 1 provides the frontend design; Phase 2 adds the Node.js / Express / MongoDB backend and connects the pages to it using `fetch()`.

## Team

| # | Full name | Student ID | Main contribution |
|---|---|---|---|
| 1 | Jana Tamer Abdelhamid Abdelhafez Soliman | 2406243722 | Backend setup, MongoDB connection, authentication (signup/login/logout, bcrypt, JWT middleware), login and signup pages |
| 2 | Menna El-Sayed Hassan El-Sayed (Team Leader) | 2406245912 | Services model, CRUD API, seed data, landing page services section |
| 3 | Sara Mohammed Hasan | 2406248307 | Pets model, Pets API, My Pets page |
| 4 | Adham Mohamed Farouk Moharram | 2406248862 | Appointment model, appointment creation API, Booking page |
| 5 | Jana Wesam Ahmed Shafik Ahmed | 2406241496 | User profile API, My Account page |
| 6 | Rahma Ahmed Ibrahem Mohamed | 2406246664 | Services listing, service details and manage services pages, validation, admin protection, API tests |
| 7 | Ziad Mohamed Abdelnaby Radwan | 2406252127 | My Appointments page, appointment retrieval/update/cancel APIs, final integration and testing |

## Tech stack

- **Frontend:** HTML5, CSS3, vanilla JavaScript, Fetch API
- **Backend:** Node.js, Express, Mongoose, MongoDB, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `dotenv`
- **Tests:** Node.js built-in test runner (`node:test`)

## Project structure

```text
PawCare/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── utils/
│   ├── .env.example
│   ├── data.js
│   ├── seed.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── assets/
│   ├── css/
│   ├── js/
│   └── HTML pages
├── docs/
│   ├── screenshots/
│   └── API notes
└── README.md
```

## Database

The application uses four Mongoose collections. Each model has more than five relevant fields, including required fields.

| Collection / model | Main fields |
|---|---|
| Users | name, email, password hash, phone, address, createdAt |
| Services | name, category, description, price, duration, image, available, featured |
| Pets | owner, name, species, breed, gender, birth, weight, vaccine, notes |
| Appointments | owner, pet, service, appointmentDate, appointmentTime, groomer, status, payment, notes |

`npm run seed` inserts 12 realistic service documents into the Services collection. It does not delete user, pet, or appointment records. If `ADMIN_EMAILS` and `ADMIN_PASSWORD` are configured, it creates the first admin account only if that email does not already exist.

## How to install and run

### Requirements

- Node.js 18 or newer (Node.js 22 is supported)
- MongoDB running locally or a MongoDB Atlas database

### Environment variables

1. Open a terminal in `backend/`.
2. Copy `.env.example` to `.env`.
3. Set the values below:

| Variable | Description |
|---|---|
| `PORT` | Server port; defaults to `5000` |
| `MONGO_URI` | MongoDB connection string; use the `pawcare` database |
| `JWT_SECRET` | Random secret string; use at least 32 characters |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |
| `ADMIN_EMAILS` | Comma-separated email addresses allowed to manage services |
| `ADMIN_PASSWORD` | Optional first-admin password used by the seed script; remove it after creating the admin |

**Important:** If `ADMIN_PASSWORD` contains `#`, put the complete value in double quotes in `.env`, for example `ADMIN_PASSWORD="My#StrongPass123!"`. Otherwise dotenv treats the `#` as the start of a comment and truncates the password, so the admin account may not be created with the intended password.

### Commands

From the `backend/` directory, run:

```bash
npm install
npm run seed
npm run dev
```

Then open <http://localhost:5000>. The Express server serves the frontend pages as well as the API.

### Tests

Run the database-independent booking-rule unit tests (works without a running server or MongoDB):

```bash
npm test
```

For API integration tests, first start MongoDB, configure `backend/.env`, run `npm run seed`, and start the app with `npm run dev` in another terminal. Then run from `backend/`:

```bash
npm run test:api
```

The API tests create temporary test users and records in the configured database. Use a development/test database, not a production database.

## API routes

All protected routes require `Authorization: Bearer <JWT>`.

| Method | Route | Description | Access |
|---|---|---|---|
| POST | `/api/auth/signup` | Register a user | Public |
| POST | `/api/auth/login` | Log in and receive a JWT | Public |
| POST | `/api/auth/logout` | Log out client-side session | Public |
| GET | `/api/auth/me` | Get current user | Authenticated |
| GET | `/api/users/me` | Get current profile | Authenticated |
| PUT | `/api/users/me` | Update profile | Authenticated |
| PUT | `/api/users/me/password` | Change password | Authenticated |
| DELETE | `/api/users/me` | Delete own account | Authenticated |
| GET | `/api/services` | List services; supports category, available, featured, q, minPrice, maxPrice, sort, limit filters | Public |
| GET | `/api/services/:id` | Get one service | Public |
| POST | `/api/services` | Create a service | Admin |
| PUT | `/api/services/:id` | Update a service | Admin |
| DELETE | `/api/services/:id` | Delete a service | Admin |
| GET | `/api/admin/check` | Check admin access | Authenticated |
| GET | `/api/pets` | List current user's pets | Authenticated |
| POST | `/api/pets` | Add a pet | Authenticated |
| GET | `/api/pets/:id` | Get one owned pet | Owner only |
| PUT | `/api/pets/:id` | Update an owned pet | Owner only |
| DELETE | `/api/pets/:id` | Delete an owned pet | Owner only |
| GET | `/api/appointments/availability?date=YYYY-MM-DD` | Check groomer/time availability | Authenticated |
| POST | `/api/appointments` | Book an appointment for an owned pet | Authenticated |
| GET | `/api/appointments` | List current user's appointments | Authenticated |
| GET | `/api/appointments/:id` | Get one owned appointment | Owner only |
| PUT | `/api/appointments/:id` | Reschedule or update notes/payment | Owner only |
| DELETE | `/api/appointments/:id` | Cancel an appointment (soft cancel) | Owner only |
| GET | `/api/health` | Health check | Public |

Appointment status is controlled by salon administrators; customers cannot change it through `PUT`. Customers can cancel their own appointment through `DELETE`; cancellation preserves the record and marks its status as `cancelled`. Rescheduling resets the status to `pending` for salon confirmation.

Invalid/missing data and malformed IDs return `400`; missing resources return `404`; authentication and permission errors return `401` / `403`; duplicate or booking conflicts return `409`.

More details: [Services API](docs/services-api.md), [Pets API](docs/pets-api.md), and [Appointments API](docs/appointments-api.md).

## Security and data ownership

- Passwords are hashed with bcrypt; JWT tokens are verified using HS256 and an expiry.
- Service create/update/delete operations are admin-only.
- Pet and appointment queries are scoped to the authenticated user's ID. Owner IDs supplied by clients are not trusted.
- Appointment status changes are not permitted to customer accounts; customers use the cancellation endpoint to cancel.
- Request fields are whitelisted and validated; invalid IDs and values return clear client errors.
- Helmet security headers, login/signup rate limiting, a 10 KB JSON body limit, and CORS disabled by default.
- `.env` and all `node_modules` folders are excluded by `.gitignore`; do not commit credentials.

## Screenshots

The following screenshots are included in `docs/screenshots/`:

| Page | Light mode | Dark mode |
|---|---|---|
| Landing page | `landing-light.png` | `landing-dark.png` |
| Services | `services-light.png` | `services-dark.png` |
| Service details | `service-details-light.png` | `service-details-dark.png` |
| Manage services | `manage-services-light.png` | `manage-services-dark.png` |
| Booking | `booking-light.png` | `booking-dark.png` |
| My Pets | `my-pets-light.png` | `my-pets-dark.png` |
| My Appointments | `my-appointments-light.png` | `my-appointments-dark.png` |
| My Account | `my-account-light.png` | `my-account-dark.png` |

These image files document the pages and their light/dark appearances. They do **not** independently prove that Member 1's Figma source file, components, or light/dark design deliverables were completed; those must be checked in the team's Figma file separately.

## Submission checklist

- [ ] Configure a real MongoDB URI in `backend/.env` (do not submit `.env`).
- [ ] Run `npm install`, `npm run seed`, `npm run dev`, `npm test`, and `npm run test:api`.
- [ ] Verify the full user journey against the running MongoDB database: signup → login → add pet → book service → view appointment → reschedule → cancel.
- [ ] Restart the server and verify that users, pets, services, and appointments remain in MongoDB.
- [ ] Confirm the repository is public and opens in a private/incognito browser window.
- [ ] Confirm the Google Form/team registration is submitted.
- [ ] Verify Member 1's Figma file and light/dark deliverables separately.
