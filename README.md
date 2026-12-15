# PawCare

Pet grooming and care web app: book services, manage your pets and appointments, and keep your account, all saved in MongoDB.
(Phase 2 of the Web Programming project — Faculty of Computers and Data Science, Alexandria University.)

## Team
| Member | Student ID | Main contribution |
|---|---|---|
| _Member 1 name_ | _ID_ | Authentication, MongoDB connection, backend setup, login/signup |
| _Member 2 name_ | _ID_ | Services model + CRUD API, seed data, landing page services |
| _Member 3 name_ | _ID_ | Pets API + My Pets page |
| _Member 4 name_ | _ID_ | Appointment creation + Booking page |
| _Member 5 name_ | _ID_ | User profile API + My Account page |
| _Member 6 name_ | _ID_ | Services listing, details and manage pages |
| _Member 7 name_ | _ID_ | My Appointments + appointment management |

## Tech stack
- **Frontend:** HTML, CSS, vanilla JavaScript (`fetch`)
- **Backend:** Node.js, Express, Mongoose, MongoDB (Atlas), JWT, bcryptjs

## Project structure
```
backend/    server.js, config/, models/, controllers/, routes/, middleware/, data.js, seed.js, package.json
frontend/   Phase 1 pages: HTML, CSS (css/), JS (js/), images (assets/)
docs/       API notes
```

## How to run
1. Install [Node.js](https://nodejs.org) (18+) and have a MongoDB database (a free MongoDB Atlas cluster, or local MongoDB).
2. Create `backend/.env` (copy `backend/.env.example`):
   - `PORT` — default 5000
   - `MONGO_URI` — your MongoDB connection string (database name `pawcare`)
   - `JWT_SECRET` — long random text (at least 32 characters; the server refuses to start if it is shorter than 16)
   - `JWT_EXPIRES_IN` — e.g. `7d`
   - `ADMIN_EMAILS` — comma-separated emails allowed to add/edit/delete services (empty = nobody can)
   - `ADMIN_PASSWORD` — optional: `npm run seed` uses it to create the first admin (the first email in `ADMIN_EMAILS`); remove it afterwards
3. Then:
```bash
cd backend
npm install
npm run seed     # fills the services collection (12 services)
npm run dev      # http://localhost:5000
```
The server also serves the `frontend/` pages, so open http://localhost:5000.

To manage services, log in with the admin account (the email in `ADMIN_EMAILS`) and open the manage page.

## Security measures
- Passwords hashed with bcrypt; password rules enforced in the browser **and** on the server; JWT (HS256 only) with expiry.
- Service management is admin-only and **denied by default**; users can only touch their own data (pets, appointments, profile).
- Input is whitelisted and validated (no mass assignment, no HTML in text fields, safe image links); invalid ids and values return 400, not 500.
- No NoSQL operator injection (values are cast to strings/numbers; unknown query keys are ignored); regex search text is escaped.
- `helmet` security headers, rate limiting (login/signup are limited against brute force), 10 KB body limit, CORS off by default.
- Only `frontend/` is served to browsers: source code, `package.json` and `.env` are not reachable. `.env` and `node_modules` are in `.gitignore`.

## API routes
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/signup` | Create an account (returns a token) |
| POST | `/api/auth/login` | Log in (returns a token) |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | Current user (token required) |
| GET | `/api/services` | All services; filters `category`, `available`, `featured`, `q`, `minPrice`, `maxPrice`, `sort`, `limit` |
| GET | `/api/services/:id` | One service |
| POST | `/api/services` | Add a service (token required) |
| PUT | `/api/services/:id` | Edit a service (token required) |
| DELETE | `/api/services/:id` | Delete a service (token required) |
| GET | `/api/health` | Health check |

_Each member: add your routes here (pets, appointments, users/me...)._
Details of the services API: [docs/services-api.md](docs/services-api.md).

## Screenshots
_Add screenshots of the main pages (light and dark)._
