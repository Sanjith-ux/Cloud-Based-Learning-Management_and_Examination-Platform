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

## Exams, submissions and results

All routes need `Authorization: Bearer <token>`. Responses are `{ success, data }`.

| Method & path | Who | What it does |
|---|---|---|
| `POST /api/exams` | teacher | Create an exam (with questions) in one of your courses |
| `GET /api/exams` | teacher / student | Teacher: your exams (`?courseId=` to filter). Student: published exams in courses you are enrolled in, with `submission_id` if already taken |
| `GET /api/exams/:id` | teacher / student | Teacher: the exam with correct answers. Student: questions **without** answers, only while the exam is open and not yet submitted |
| `PUT /api/exams/:id` | teacher | Update fields; `questions` replaces all questions |
| `DELETE /api/exams/:id` | teacher | Delete (409 once students have submitted) |
| `PATCH /api/exams/:id/publish` | teacher | Publish (needs at least one question). Body `{ "published": false }` unpublishes |
| `POST /api/exams/:id/submit` | student | Submit answers once: `{ answers: [{ questionId, answer }], timeTaken, violations }` |
| `GET /api/exams/:id/submissions` | teacher | All submissions for your exam |
| `GET /api/results/my`, `GET /api/submissions/my` | student | Your results |
| `GET /api/results/:id` | student / teacher | One result with answers. Students see which answers were right only after the exam closes |
| `GET /api/results/performance` | student | Your average per month vs. the average of everyone on the same exams |
| `GET /api/results/course/:courseId` | teacher | All results for your course |

Exam body:

```json
{
  "title": "Midterm", "description": "Answer all questions", "course_id": 1,
  "duration": 60, "passing_marks": 15,
  "start_time": "2026-11-20T09:00:00Z", "end_time": "2026-11-20T11:00:00Z",
  "questions": [
    { "text": "2 + 2?", "type": "mcq", "options": ["3", "4"], "correct_answer": 1, "marks": 10 },
    { "text": "The sky is blue.", "type": "true-false", "correct_answer": "True", "marks": 5 },
    { "text": "Capital of France?", "type": "short", "correct_answer": "Paris", "marks": 5 },
    { "text": "Explain recursion.", "type": "short", "marks": 10 }
  ]
}
```

Grading is automatic. MCQ answers are the option index. True/false and short answers are matched
ignoring case and extra spaces. A short question with no `correct_answer` scores 0 and the
submission gets `needs_review: true` so a teacher can mark it.

Rules:
- Submissions are accepted from `start_time` until 2 minutes after `end_time`, once per student.
- After the first submission, `questions`, `duration` and `passing_marks` are locked.
