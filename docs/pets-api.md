# Pets API (Member 3)

All routes require `Authorization: Bearer <JWT>`. The server derives the owner from the verified token; clients cannot choose or change a pet's owner.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/pets` | List the signed-in user's pets |
| GET | `/api/pets/:id` | Get one pet owned by the signed-in user |
| POST | `/api/pets` | Create a pet for the signed-in user |
| PUT | `/api/pets/:id` | Update a pet owned by the signed-in user |
| DELETE | `/api/pets/:id` | Delete a pet owned by the signed-in user |

Pet fields: `name` (required), `species` (`Dog`, `Cat`, or `Other`), `breed`, `gender`, `birth`, `weight`, `vaccine`, and `notes`. The API validates inputs and scopes reads, updates, and deletes by both pet ID and authenticated owner.
