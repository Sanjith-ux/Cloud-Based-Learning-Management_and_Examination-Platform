# EduCloud Backend

Node.js + Express + PostgreSQL API.

## Run the backend

```bash
cd backend
npm install
cp .env.example .env        # then fill in your own values
npm run db:init             # creates the users table
npm run db:seed             # (dev only) creates demo users
npm run dev                 # starts the API on PORT (default 5000, set 5001 on macOS)
npm test                    # runs the API tests (needs PostgreSQL)
```

## Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | API port (5001; macOS AirPlay uses 5000) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | PostgreSQL connection |
| `JWT_SECRET` | Secret used to sign tokens (long random string, never commit) |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |

Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

If `db:init` says `permission denied for schema public` (PostgreSQL 15+), run as a
PostgreSQL admin: `GRANT ALL ON SCHEMA public TO <DB_USER>;`

## Authentication

- **Register** – `POST /api/auth/register` with `name`, `email`, `password` (min 8 chars) and optional
  `role` (`student` or `teacher`; default `student`). Admins cannot be created via the API.
  The password is hashed with bcrypt; only `password_hash` is stored. Duplicate email returns `409`.
- **Login** – `POST /api/auth/login` with `email` and `password`. Returns `{ token, user }`.
  Wrong email or password both return the same `401` message.
- **JWT** – the token contains the user `id` and `role`, is signed with `JWT_SECRET` and expires after
  `JWT_EXPIRES_IN`.
- **Protected routes** – send `Authorization: Bearer <token>`. The middleware in
  `src/middleware/auth.js` verifies the token and returns `401` if it is missing, invalid or expired.
  `GET /api/auth/me` is protected and returns the current user.
- **Demo users** (`npm run db:seed`, refused when `NODE_ENV=production`):
  `student@demo.com`, `teacher@demo.com`, `admin@demo.com`, password `password`.
  For local development only.
