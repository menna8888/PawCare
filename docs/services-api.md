# Services API (Member 2)

Base URL: `http://localhost:5000/api/services` · Responses are JSON · Errors look like `{ "message": "..." }`.

## Service document
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | created by MongoDB |
| `name` | String | required, unique, max 80 |
| `category` | String | required, free text up to 50 (seed uses Grooming, Bathing, Trimming, Nail Care, Health Care, Spa) |
| `description` | String | required, max 1000 |
| `price` | Number | required, >= 0 (EGP) |
| `duration` | Number | required, minutes (5 – 600) |
| `image` | String | file name (`svc2.jpg`), path (`assets/images/svc2.jpg`) or http(s) link; empty = default picture |
| `available` | Boolean | default `true` |
| `featured` | Boolean | default `false`; the 4 featured services are the landing-page cards and slider |
| `createdAt`, `updatedAt` | Date | automatic |

## Routes
| Method | Route | Auth | What it does |
|---|---|---|---|
| GET | `/api/services` | public | All services. Optional filters below |
| GET | `/api/services/:id` | public | One service |
| POST | `/api/services` | login (+ admin) | Create (201) |
| PUT | `/api/services/:id` | login (+ admin) | Update any of the fields (200) |
| DELETE | `/api/services/:id` | login (+ admin) | Delete (200) |

Write routes need the header `Authorization: Bearer <pawcare_token>` **and** an admin account.
Admins are the emails listed in `ADMIN_EMAILS` in `backend/.env` (comma separated).
**Secure by default:** if `ADMIN_EMAILS` is empty nobody can change services (403), because signup is open to everyone.
`npm run seed` can create the first admin for you: set `ADMIN_EMAILS` and `ADMIN_PASSWORD` in `.env` (see README).

### Query filters for `GET /api/services`
`?category=Grooming` (case-insensitive; unknown category = empty list) · `?available=true|false` · `?featured=true` · `?q=bath` (name contains)
· `?minPrice=100&maxPrice=300` · `?sort=price|-price|name|-name` · `?limit=4`. They can be combined.

### Status codes
| Code | When |
|---|---|
| 200 / 201 | OK / created |
| 400 | missing or invalid data (also: non-text values, `<` `>` in text, bad image link, price > 100000), bad id (not a valid ObjectId), unknown category, bad filter value, bad JSON |
| 401 | no token / invalid token on a write route |
| 403 | logged in but not an admin |
| 404 | service id not found, or unknown `/api/...` route |
| 409 | a service with the same name already exists |

## Validation & safety notes
- Only the 8 known fields are accepted (`_id`, `createdAt`... are ignored: no mass assignment).
- `name` / `category` / `description` cannot contain `<` or `>`; `image` must be a file name, `assets/images/...` or an `http(s)` link (no `javascript:`, `data:` or `..`).
- Validation is layered: Member 6's `validateService.js` (ids and body) first, then the Mongoose model.
- Search text is escaped before it is used as a regex; `limit` is capped at 100; `sort` accepts only 4 fixed values.
- Frontend pages must still escape everything they print (`textContent` or an `esc()` helper).

## Seed
`npm run seed` deletes ONLY the services collection and inserts the 12 services in `data.js`
(it never touches users). Safe to run many times.

## Related routes
`GET /api/admin/check` (Member 6): 200 admin · 401 not logged in · 403 normal user. Used by the services pages to show/hide the manage link.

## Files
`backend/models/Service.js` · `backend/controllers/serviceController.js` · `backend/routes/serviceRoutes.js`
· `backend/middleware/adminMiddleware.js` + `validateService.js` (Member 6) · `backend/data.js` · `backend/seed.js` · landing page: `frontend/index.html` + `frontend/js/main.js`

## Pages that use this API
Landing page cards + slider (Member 2) · `services.html`, `service-details.html`, `manage-services.html` (Member 6, see `docs/member6-services-pages.md`).
