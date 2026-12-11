# Sweety — Blood Glucose Tracker

A calm, private journal for four blood glucose readings a day, with daily, month-to-date and previous-month reports.

Made by [Naman Namdev](https://github.com/namdevnaman) with React, Express and PostgreSQL.

**Live demo:** [https://sweety-kzdf.onrender.com](https://sweety-kzdf.onrender.com) · Demo login: `demo@sweety.app` / `Sweety123!` · Anyone can also register a private account.

![The Sweety journal on desktop](screenshots/03-journal.png)

## What it does

- **Private accounts.** Register and sign in with an email and password; passwords are hashed with bcrypt. Every reading query is scoped to the signed-in user.
- **Four readings a day.** Morning (fasting), after breakfast, after lunch and after dinner. One reading per slot per date.
- **Validated input.** Values are whole numbers between 40 and 600 mg/dl, dates cannot be in the future, and a fifth reading or a duplicate slot is rejected with the exact brief messages.
- **A daily journal.** See all four slots at a glance, add, edit or delete a reading, and read a daily summary of the highest, lowest and average value.
- **Reports.** Daily, month-to-date and the previous full calendar month, each with highest, lowest, average (one decimal) and reading count. Daily reports list every reading with its slot.
- **A chart, not just numbers.** Readings over time with the general 70–140 mg/dl target band shaded.
- **Empty states that say what to do next.** No fake zeroes, no broken charts.
- **Designed for real screens.** Responsive down to 390 px, keyboard accessible, visible focus, reduced-motion support, and no emoji.

### Screens

| Daily journal | Add a reading |
| --- | --- |
| ![Journal](screenshots/03-journal.png) | ![Add reading dialog](screenshots/04-add-reading.png) |

| Reports | Empty report |
| --- | --- |
| ![Month to date report](screenshots/06-reports-month-to-date.png) | ![Empty report](screenshots/08-reports-empty.png) |

| Mobile journal | Mobile reports |
| --- | --- |
| <img src="screenshots/11-mobile-journal.png" alt="Mobile journal" width="320" /> | <img src="screenshots/12-mobile-reports.png" alt="Mobile reports" width="320" /> |

The full set, including sign-in, registration, last month, daily report and the 404 page, lives in [`screenshots/`](screenshots/).

## Stack

| Layer | Choice |
| --- | --- |
| Client | React 19, TypeScript, Vite, Tailwind CSS v4, Radix UI primitives, Motion, Recharts, Sonner |
| API | Node.js, Express 5, PostgreSQL via `pg`, JWT in an httpOnly cookie, bcryptjs, Helmet, rate limiting |
| Tests | `node:test` + supertest for the API, Vitest + Testing Library for the client |
| Delivery | npm workspaces, Docker, Render live deployment, GitHub auto-deploy on push to `main` |

No ORM: the schema is small and the SQL is explicit. No client-side state library: React state and fetch are enough for this surface.

## Run it locally

**Prerequisites:** Node.js 22+, PostgreSQL 14+, npm 10+.

```bash
git clone git@github.com:namdevnaman/Sweety-Blood-Glucose-Tracker.git
cd Sweety-Blood-Glucose-Tracker

cp .env.example .env
# Set DATABASE_URL and JWT_SECRET in .env if your local Postgres differs.

createdb sweety            # or: psql -c 'CREATE DATABASE sweety;'
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api` to the API on port 4000.

### Demo account

The seed script creates a demo patient with 80 days of readings:

```text
Email:    demo@sweety.app
Password: Sweety123!
```

The sign-in screen also has a **Use demo** button. Seed data is deterministic and can be regenerated at any time with `npm run db:seed`.

## Environment

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `NODE_ENV` | `development` | `production` serves the built client from Express |
| `DATABASE_URL` | `postgres://localhost:5432/sweety` | PostgreSQL connection string |
| `JWT_SECRET` | development-only fallback | Required in production |
| `APP_TIMEZONE` | `Asia/Kolkata` | Defines "today" for future-date validation and reports |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin in development |
| `COOKIE_SECURE` | follows `NODE_ENV` | Set `false` only when production is served over plain HTTP (Docker on localhost) |
| `VITE_API_URL` | `/api` | Only needed when the client is hosted separately |

Both the repo-root `.env` and `server/.env` are read. The root file is enough for normal use.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API with `node --watch` and the Vite client together |
| `npm run build` | Type-check and build the client |
| `npm start` | Start the production API (serves `client/dist` when built) |
| `npm run db:migrate` | Create the database if needed and apply the schema |
| `npm run db:seed` | Reset the demo patient and their readings |
| `npm test` | Run API tests, then client tests |

## API

All reading and report routes require the session cookie. JSON in, JSON out.

| Method | Route | Notes |
| --- | --- | --- |
| `POST` | `/api/auth/register` | `{ name, email, password }` |
| `POST` | `/api/auth/login` | `{ email, password }` |
| `POST` | `/api/auth/logout` | Clears the cookie |
| `GET` | `/api/auth/me` | Current user, or `401` |
| `GET` | `/api/readings?date=YYYY-MM-DD&page=1&limit=50` | Limit is capped at 100; returns `{ readings, pagination }` |
| `POST` | `/api/readings` | `{ date, slot, value }` |
| `PUT` | `/api/readings/:id` | Any of `{ date, slot, value }` |
| `DELETE` | `/api/readings/:id` | `204` |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Selected date |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | 1st of the month through the selected date |
| `GET` | `/api/reports/monthly?date=YYYY-MM-DD` | The full calendar month before the selected date |
| `GET` | `/api/health` | Database connectivity check |

Errors have the shape `{ "error": "Message for the user." }`.

| Status | Meaning |
| --- | --- |
| `400` | Invalid input, including past/future dates and out-of-range values |
| `401` | Missing, expired or invalid session |
| `404` | Reading not found, or not owned by the signed-in user |
| `409` | Duplicate slot for the date, or four readings already exist |

### Reading rules and messages

- `Please enter a glucose value.`
- `Value must be between 40 and 600 mg/dl.`
- `You already have an After lunch reading for this date.` (slot name changes)
- `You can add only 4 readings per day.`
- `Date cannot be in the future.`

The same messages are owned by the API in `server/src/validation.js`, so the client cannot drift from the server rules.

## Data model

```text
users     id, name, email (unique), password_hash, created_at
readings  id, user_id → users, reading_date (DATE), slot, value, created_at, updated_at
          UNIQUE (user_id, reading_date, slot)
          CHECK value BETWEEN 40 AND 600
          CHECK slot IN ('morning', 'after_breakfast', 'after_lunch', 'after_dinner')
```

Dates are handled as `YYYY-MM-DD` strings end to end, with a `pg` type parser for PostgreSQL `DATE`, so a reading never shifts across a timezone.

## Tests

```bash
npm test
```

- **22 API tests** cover registration, login, session expiry, validation order, ownership, duplicate slots, the four-reading limit, pagination, report ranges, aggregates and empty reports. The suite creates and uses a separate `sweety_test` database.
- **3 client tests** cover the reading form: the missing-value message, the 40–600 range, and a successful save.

## Live deployment

Current deployment: [https://sweety-kzdf.onrender.com](https://sweety-kzdf.onrender.com) on Render (Docker, Singapore). Pushes to `main` redeploy automatically.

Demo login:

```text
Email:    demo@sweety.app
Password: Sweety123!
```

The demo account is shared by everyone who has the URL, so treat its readings as public. Visitors who want private data can register their own account.

Render's free web service sleeps after 15 minutes without traffic and wakes in about a minute. The current database is a free Render Postgres database created for this deployment; free Render Postgres databases expire after 30 days (10 Jan 2027 for this one), so for a permanent free setup, point `DATABASE_URL` to Neon using the included Blueprint below.

### Deploy your own copy

GitHub holds the source and triggers a deploy on every push. GitHub Pages alone cannot run this app: it needs an Express process and PostgreSQL. The included Blueprint runs the Docker image on Render and connects it to a free Neon Postgres database.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/namdevnaman/Sweety-Blood-Glucose-Tracker)

1. In [Neon](https://console.neon.tech), create a project in the **Singapore** region and copy the **direct** connection string (turn connection pooling off). It ends with `sslmode=require`.
2. Open the deploy link above, sign in with GitHub, and approve the Blueprint. Paste the Neon connection string when Render asks for `DATABASE_URL`.
3. The first boot applies the schema and seeds the demo journal. The public URL is shown on the Render service page.

## Docker

```bash
docker compose up --build
```

Open <http://localhost:4000>. The container applies the schema and seeds the demo patient on start, so the demo account works immediately. Postgres data lives in the `sweety-db` volume.

For anything beyond local evaluation:

- Set a real `JWT_SECRET` (`JWT_SECRET=... docker compose up`).
- Serve over HTTPS and leave `COOKIE_SECURE` unset (Secure cookies).
- Change the demo seeding step in `docker-compose.yml` if you do not want the demo account on every restart.

## Design notes

The interface is a **warm clinical ledger**: paper, ink, deep pine and marigold rather than the default medical cyan. Inter carries the UI; Fraunces is reserved for the wordmark so the log itself stays quiet. Dividers, aligned tabular figures and a ruled list do the structural work instead of cards inside cards.

- One authored motion moment: the sample-day glucose trace on the sign-in screen. Everything else is 150–250 ms feedback.
- Numbers animate only when data changes; reduced-motion users get the final value immediately.
- The 70–140 mg/dl band is labelled as a general reference, not medical advice, in the journal, reports and footer.
- Empty states explain the next action instead of showing an empty chart.
- The Kenpath mark in the sidebar and footer links to [kenpath.io](https://kenpath.io).

## Assumptions and deliberately skipped scope

- Four fixed slots, one reading per slot per date. Readings are not editable into the future.
- "Today" follows `APP_TIMEZONE` on the server. The browser's date picker also prevents picking a future date locally.
- Reports are inclusive ranges and include every reading in the period, regardless of how many days have readings.
- Authentication is a seven-day JWT in an httpOnly, SameSite=Lax cookie. There is no email verification, password reset or account deletion in this scope.
- Redis/BullMQ, a doctor role and audit logging were considered as bonus items but not built. They would add infrastructure with no use in the requested flow; the time went into validation, ownership, tests and the reporting UI instead.
- The API supports pagination; the day journal does not use it because a day can hold at most four readings. The reports page shows aggregates and the chart for long ranges, and the full reading list for a single day.

## Project structure

```text
client/
  src/components/       brand, app shell, reading form, chart, UI primitives
  src/lib/              API client, auth context, dates, glucose helpers
  src/pages/            auth, journal, reports, not found
  src/test/             Vitest setup
server/
  db/schema.sql
  scripts/              migrate, seed, test runner
  src/routes/           auth, readings, reports
  src/                  config, auth, dates, validation, reports, db
  tests/                node:test + supertest suites
screenshots/            desktop and mobile captures used above
```

---

Made by [Naman Namdev](https://github.com/namdevnaman), December 2026.
