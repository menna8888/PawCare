# Services pages & management UI (Member 6)

| File | What it does |
|---|---|
| `frontend/services.html` + `js/services.js` | All services from the API, search, category filter (`?category=`), sort |
| `frontend/service-details.html` + `js/service-details.js` | One service (`?id=`), Book Now button, related services |
| `frontend/manage-services.html` + `js/manage-services.js` | Add / edit / delete / toggle availability (admin only) |
| `frontend/css/services.css`, `js/services-common.js` | Shared style and helpers (fetch, escaping) |
| `backend/middleware/adminMiddleware.js` | Only admins may change services (403 otherwise) |
| `backend/middleware/validateService.js` | Validates the id and the body (400) |
| `backend/routes/adminRoutes.js` | `GET /api/admin/check` |
| `backend/tests/services.api.test.js` | API tests (400/401/403/404, filter, create/update/delete) |

## Admin
Admins are the emails in `ADMIN_EMAILS` in `backend/.env`. Create that account with Signup (or let `npm run seed` create it from `ADMIN_PASSWORD`), log in, and open `manage-services.html`.

## Run the API tests (server running and seeded)
```
cd backend
ADMIN_EMAIL=admin@pawcare.com ADMIN_PASSWORD=YourPass node --test tests/services.api.test.js
```
(PowerShell: `$env:ADMIN_EMAIL="..."; $env:ADMIN_PASSWORD="..."; node --test tests/services.api.test.js`)

## Persistence check
Add a service in manage-services, stop and restart the server, open services.html: it is still there.

Open the site from http://localhost:5000 (the API is same-origin; CORS is closed).
