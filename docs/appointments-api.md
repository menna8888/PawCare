# Appointments API: creation (Member 4)

All routes need `Authorization: Bearer <token>`. The owner is always the logged-in user (never taken from the body).
Member 7 adds list / get / update / cancel in the same files.

## POST /api/appointments
Body:
```json
{ "service": "<serviceId>", "pet": "<petId>", "appointmentDate": "2026-12-20", "appointmentTime": "10:00",
  "groomer": "Omar Said", "notes": "optional, max 200", "payment": "At the salon" }
```
`groomer` is optional (empty = first free groomer). `payment` is `At the salon` (default) or `Online`.
Allowed times: 09:00, 10:00, 11:00, 12:00, 13:30, 14:30, 16:00, 17:00. Date: today up to 60 days ahead, not in the past.

| Status | When |
|---|---|
| 201 | Booked. Returns `{ message, appointment }` with `service` and `pet` filled in; status starts as `pending` |
| 400 | Missing/invalid id, bad date or time, past time, unknown groomer/payment, HTML in notes, service not available |
| 401 | No token or invalid token |
| 404 | Service not found, or the pet does not exist / belongs to another user |
| 409 | The pet already has a visit then, the chosen groomer is booked, or nobody is free |

Only `pending` and `confirmed` visits block a slot. Cancelled and done ones do not.

## GET /api/appointments/availability?date=YYYY-MM-DD
Returns `{ date, slots, groomers, busy: [{groomer, time}], myPets: [{pet, time}] }`. `busy` has no personal data.
The booking page uses it to grey out taken times.

## Related member integrations
- **Member 3:** the pets API returns `{ count, pets }`; pet ownership is derived from the authenticated user. Pet species values are `Dog`, `Cat`, and `Other`.
- **Member 7:** My Appointments reads `appointmentDate`, `appointmentTime`, and status (`pending`, `confirmed`, `done`, `cancelled`) from MongoDB.

## Tests
`cd backend && node --test tests/appointmentRules.test.js` (no database needed).

## Member 7: My Appointments API

All routes below require `Authorization: Bearer <token>`. Customer reads and updates are scoped to the authenticated user's `owner` ID; an appointment belonging to another customer is returned as 404. Salon administrators may update appointment status for salon operations.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/appointments` | List the logged-in user's appointments (populated pet and service details). |
| GET | `/api/appointments/:id` | Get one appointment owned by the logged-in user. |
| PUT | `/api/appointments/:id` | Customers can update date/time (reschedule), notes, or payment. Only salon administrators can change status. Rescheduling resets status to `pending`. |
| DELETE | `/api/appointments/:id` | Cancel the appointment by setting status to `cancelled`; history is retained. |

Invalid IDs and invalid input return 400; missing or non-owned appointments return 404; slot conflicts return 409. DELETE is intentionally a soft cancellation so appointment history remains available and cancelled slots no longer block booking.

Example reschedule body:
```json
{ "appointmentDate": "2026-12-20", "appointmentTime": "10:00" }
```
Example status update (salon administrator only):
```json
{ "status": "confirmed" }
```
Customer attempts to change status through `PUT` return `403`; customers cancel their own appointments through `DELETE`.
