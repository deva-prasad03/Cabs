<!-- Set up this app on Neon.
1. `npm i -g neon@latest`. If that fails, use `npx neon@latest` in place of `neon`.
   If a neon command opens a browser sign-in, tell me to finish it there. If that times out or fails, ask me to run `neon login`, then retry.
2. In the project root:
   neon init -y --org-id org-morning-sunset-85346864 --project-id flat-block-97033980 --branch production --services postgres
3. `neon deploy`. It provisions the services in neon.ts and pulls their env vars into `.env.local` (or `.env` if it exists).
4. Wire each service into the app's code using those env vars. Consult the installed Neon agent skills for best practices, e.g., what database driver to use given the app architecture and hosting runtime.
5. Prove it works: `npm run build` must pass, then start the app, each wired service must be tested to prove it works end to end.
6. Report what changed, the command output that proves step 5, and anything that failed. -->



# CabLedger

A personal, single-driver trip and vehicle ledger. It tracks the money a driver
actually earns — from their own car, from sending that car out with a hired
driver, and from acting as a driver in someone else's car — against every rupee
spent keeping the business on the road.

There is **no platform commission tracking** anywhere in the schema, API or UI.
This is not a SaaS product and there is no admin panel: one driver, one login,
one ledger.

## Features

- **Dashboard** — net earnings, net profit, pending payments, distance, active
  days, earnings-vs-expenses trend, work mix, payment mix, vehicle performance
  and a derived “needs attention” list.
- **Trips** — three working modes, customer and route details, odometer-based
  distance, fare/tip/toll/parking/other charges, discounts, hired-driver fees,
  partial payments and automatic payment status.
- **Expenses** — fuel with litres and rate-per-litre, maintenance, repairs,
  tolls, parking, insurance, permits, EMI, driver payments, food and more.
- **Vehicles** — multiple cars with rates, odometers, ownership and per-vehicle
  profit. Each vehicle has its own trips, costs and service history.
- **Maintenance** — service history with next-due date/odometer. A maintenance
  cost automatically creates a linked expense, and updates or deletes it with
  the record.
- **Documents** — RC, insurance, licence, permit and pollution certificate with
  expiry warnings and file attachments.
- **Reports** — monthly earnings vs expenses, expense breakdown, work mix,
  payment mix, vehicle performance, best trips and CSV exports for trips,
  expenses, maintenance and a profit summary.
- **Settings** — driver profile, licence details, password change and a summary
  of the ledger rules.
- **Responsive UI** — desktop sidebar, mobile header and bottom navigation, with
  a warm cream/teal visual system and custom SVG charts.

## Stack

| Layer    | Technology                                                        |
| -------- | ----------------------------------------------------------------- |
| Frontend | React 19, Vite 7, TypeScript, Tailwind CSS 4, React Router 7      |
| Backend  | Node.js, Express 5, TypeScript, Zod, JWT, Multer                  |
| Database | PostgreSQL 16 via Prisma 7 (`@prisma/adapter-pg`)                 |
| Money    | INR (₹), stored as PostgreSQL `numeric` and serialized as numbers |
| Distance | Kilometres                                                        |

## Project layout

```
CAB_SERVICE/
├── client/                 React + Vite frontend
│   ├── public/
│   └── src/
│       ├── components/     Layout, forms, charts, modals, UI primitives
│       ├── contexts/       Auth and toast providers
│       ├── lib/            API client, formatting, hooks
│       └── pages/          Dashboard, trips, expenses, garage, reports…
├── server/                 Express + Prisma backend
│   ├── prisma/
│   │   ├── schema.prisma   Database model
│   │   ├── migrations/
│   │   └── seed.ts         Demo data
│   └── src/
│       ├── modules/        auth, profile, vehicles, trips, expenses…
│       ├── middleware/     JWT auth, errors
│       └── utils/          Dates, money, CSV, serialization
├── .pgdata/                Project-local PostgreSQL cluster (not committed)
├── package.json            Root convenience scripts
└── README.md
```

## Quick start

### Prerequisites

- Node.js 20.19 or newer
- npm 10 or newer
- PostgreSQL 16 (`initdb`, `pg_ctl`, `psql` on the PATH or at
  `/usr/lib/postgresql/16/bin`)

### 1. Install dependencies

```bash
cd CAB_SERVICE
npm install
npm run install:all
```

### 2. Configure the environment

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```dotenv
DATABASE_URL="postgresql://devs@127.0.0.1:5433/cab_service?schema=public"
JWT_SECRET="replace-with-a-long-random-string-at-least-32-chars"
PORT=4000
CLIENT_ORIGIN="http://localhost:5173"
NODE_ENV="development"
```

### 3. Start PostgreSQL

This workspace already contains a local cluster in `.pgdata` on port `5433`:

```bash
npm run db:start     # start
npm run db:status    # check
npm run db:stop      # stop
```

To create a fresh local cluster instead:

```bash
/usr/lib/postgresql/16/bin/initdb -D .pgdata --auth=trust
npm run db:start
/usr/lib/postgresql/16/bin/createdb -h 127.0.0.1 -p 5433 -U "$USER" cab_service
```

Or point `DATABASE_URL` at any PostgreSQL 16 database you already run.

### 4. Create the tables and demo data

```bash
npm run db:migrate
npm run db:seed
```

`db:migrate` applies the Prisma migrations. `db:seed` fills the ledger with two
vehicles, roughly 90 days of trips, fuel and other expenses, maintenance
records and documents. It is safe to run repeatedly: it skips if a user exists.

### 5. Run the app

```bash
npm run dev
```

- Web app: <http://localhost:5173>
- API: <http://localhost:4000/api/health>

The Vite dev server proxies `/api` and `/uploads` to Express.

### Demo login

```
Email:    driver@cab.local
Password: driver1234
```

The first-run setup screen is only available while the database has zero users.
After that, `POST /api/auth/setup` returns `403` and the login screen is shown.

## Root scripts

| Script               | What it does                                            |
| -------------------- | ------------------------------------------------------- |
| `npm run dev`        | Runs the API and Vite together with `concurrently`       |
| `npm run dev:server` | Express API with `tsx watch`                            |
| `npm run dev:client` | Vite dev server                                         |
| `npm run build`      | Type-checks and builds the client into `client/dist`     |
| `npm run typecheck`  | Type-checks both workspaces                             |
| `npm run install:all`| Installs server and client dependencies                 |
| `npm run db:start`   | Starts the local PostgreSQL cluster on port 5433        |
| `npm run db:stop`    | Stops the local PostgreSQL cluster                      |
| `npm run db:status`  | Reports whether the local cluster is running            |
| `npm run db:migrate` | Applies Prisma migrations                               |
| `npm run db:seed`    | Seeds the demo ledger                                   |

Server-only helpers: `npm --prefix server run db:generate`, `db:deploy`,
`db:studio`.

## How the money is calculated

```
gross amount  = fare + tip + toll + parking + other charges − discount
net earning   = gross amount − driver fee
pending       = max(0, gross amount − amount received)
net profit    = net earnings − expenses
```

Payment status is derived automatically:

- `PAID` — nothing pending
- `PARTIAL` — some money received, some pending
- `PENDING` — nothing received yet

Driver fees only reduce earnings on **own car · hired driver** trips. Acting
driver trips in someone else's car carry no fuel or vehicle cost in this ledger.

### Trip modes

| Mode                       | Vehicle required | Extra required field | Cost model                   |
| -------------------------- | ---------------- | -------------------- | ---------------------------- |
| `OWN_VEHICLE_SELF`         | Yes              | —                    | Fare minus no driver fee     |
| `OWN_VEHICLE_HIRED_DRIVER` | Yes              | Hired driver name    | Fare minus driver fee        |
| `OTHER_VEHICLE_SELF`       | No               | Other vehicle        | Fare only; no vehicle costs  |

If both start and end odometers are supplied, distance is calculated from them
and the vehicle odometer advances when the new reading is higher.

## Data model

- **User** — the single driver, credentials, licence details.
- **Vehicle** — registration, make/model, fuel type, ownership, rates, odometer.
- **Trip** — mode, route, customer, distance, fare components, driver fee,
  payment state, external vehicle/owner fields.
- **Expense** — category, date, amount, optional vehicle/trip, fuel litres and
  odometer, receipt URL.
- **MaintenanceRecord** — service type, description, cost, odometer, next due
  date/odometer, optional linked `expenseId`.
- **Document** — RC, insurance, licence, permit, pollution or other, with expiry
  date and optional file.

There is deliberately **no Notification table**. Reminders are derived on read
from document expiries, maintenance due dates/odometer, the driver's licence
expiry and stale pending payments.

## API overview

All routes below require `Authorization: Bearer <token>` unless noted.

| Method / path                        | Purpose                              |
| ------------------------------------ | ------------------------------------ |
| `GET /api/health`                    | Health check (public)                |
| `GET /api/auth/status`               | Whether first-run setup is needed    |
| `POST /api/auth/setup`               | Create the first driver (one time)   |
| `POST /api/auth/login`               | Sign in, returns a 7-day JWT         |
| `GET /api/auth/me`                   | Current driver                       |
| `GET/PATCH /api/profile`             | Read/update driver profile           |
| `POST /api/profile/password`         | Change password                      |
| `GET/POST /api/vehicles`             | List/create vehicles                 |
| `GET/PATCH/DELETE /api/vehicles/:id` | Vehicle detail, update, remove       |
| `GET/POST /api/trips`                | List (filter/paginate)/create trips  |
| `GET/PUT/DELETE /api/trips/:id`      | Trip detail, update, delete          |
| `GET/POST /api/expenses`             | List (filter/paginate)/create        |
| `GET/PUT/DELETE /api/expenses/:id`   | Expense detail, update, delete       |
| `GET/POST /api/maintenance`          | List/create maintenance              |
| `GET/PUT/DELETE /api/maintenance/:id`| Maintenance detail, update, delete   |
| `GET/POST /api/documents`            | List/create documents                |
| `PUT/DELETE /api/documents/:id`      | Update/delete a document             |
| `GET /api/dashboard?from=&to=`       | Dashboard aggregates and reminders   |
| `GET /api/reports?from=&to=`         | Report aggregates                    |
| `GET /api/reports/export/{kind}`     | CSV export (`trips`, `expenses`, `maintenance`, `summary`) |
| `GET /api/reminders`                 | Derived reminders                    |
| `POST /api/uploads`                  | Upload a JPG, PNG, WEBP or PDF (10 MB) |

List endpoints support `page`, `pageSize`, date ranges, category/mode/vehicle
filters and text search where relevant. Dates use `YYYY-MM-DD`.

## CSV exports

Every export is UTF-8 with a BOM so Excel opens Indian rupee and Unicode text
correctly. The Reports page uses the selected date range for all four files.

## Production

```bash
npm run build
NODE_ENV=production npm --prefix server start
```

When `client/dist/index.html` exists and `NODE_ENV=production`, Express serves
the built SPA and falls back to `index.html` for client-side routes. Set
`CLIENT_ORIGIN` to the public origin and use a strong `JWT_SECRET`.

Uploaded files live in `server/uploads/` and are served from `/uploads`. Back up
that folder together with the PostgreSQL database.

## Troubleshooting

### Login returns HTTP 500 (`/api/auth/login`)

The API is running but it cannot reach PostgreSQL. `GET /api/health` only checks
that Express is alive; it does not query the database, so it can still return
`200` while login fails.

Start the project-local database and retry:

```bash
cd CAB_SERVICE
npm run db:status
npm run db:start
```

If you use an external PostgreSQL server, check that `DATABASE_URL` in
`server/.env` points at it and that the server is accepting connections.

### The API port is already in use

Stop the other process using port `4000`, or change `PORT` in `server/.env` and
the proxy target in `client/vite.config.ts` together.

## Resetting the demo

To wipe everything and reseed:

```bash
npm --prefix server exec prisma migrate reset --force
```

The reset drops the schema, reapplies migrations and runs the configured seed
(`tsx prisma/seed.ts`). Alternatively truncate the tables and run `npm run
db:seed` again.

## Notes

- Single-driver by design. Adding a second user is not supported by the UI or
  setup flow.
- JWT tokens last 7 days. Changing the password does not revoke existing tokens;
  rotate `JWT_SECRET` to invalidate all sessions.
- All money is stored as `numeric` in PostgreSQL and serialized as numbers; the
  UI formats INR with `Intl.NumberFormat('en-IN')`.
- Platform/aggregator commission is intentionally absent.
