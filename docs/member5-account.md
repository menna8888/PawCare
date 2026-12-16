# User profile & account (Member 5)

| File | What it does |
|---|---|
| `backend/routes/userRoutes.js` | `/api/users/me` routes, all behind `protect` (Member 1) |
| `backend/controllers/userController.js` | get / update profile, change password, delete account |
| `backend/tests/users.api.test.js` | API tests (401 / 400 / update persists / password / delete) |
| `frontend/my-account.html` + `js/my-account.js` | My Account page, loads and saves everything through the API |

Uses Member 1's `User` model (`name, email, password, phone, address, createdAt`) — no second model.

## Hook-up needed in `server.js` (Member 1)
```js
app.use('/api/users', require('./routes/userRoutes'));
```
Requirements from Member 1: `protect` puts the logged-in user's document in `req.user`; the `User` model hashes `password` in a pre-save hook; the frontend token is read through `PawCareAuth.getAuthToken()` (or `localStorage.pawcare_token`).

## Routes (Authorization: Bearer <token>)
| Method | Route | Body | Result |
|---|---|---|---|
| GET | `/api/users/me` | – | `{ user }` (never the password) |
| PUT | `/api/users/me` | `name?`, `phone?`, `address?` | 200 `{ message, user }` · 400 bad data |
| PUT | `/api/users/me/password` | `currentPassword`, `newPassword` | 200 · 400 weak/same · 401 wrong current |
| DELETE | `/api/users/me` | `password` | 200 · 401 wrong password; also removes the user's pets and appointments |

## Security
- The account is always `req.user` from the token — there is no `:id`, so a user can only read or change their own account.
- Whitelist: only name/phone/address are accepted; `email`, `password`, `role`, `_id` in the body are ignored. Non-text values (e.g. `{"$ne":1}`) and `<` `>` get 400.
- Password change and account deletion re-check the current password with bcrypt.

## Notes
- Reminder switches are a per-browser preference (localStorage); they are not in the Users collection.
- The Pets / Upcoming / Total counters read `/api/pets` and `/api/appointments` (Members 3, 4, 7) and show 0 until those exist.

## Run the tests (server running)
```
cd backend
node --test tests/users.api.test.js
```
