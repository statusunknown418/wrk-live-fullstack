# LedgerOps — Multi-Tenant Adjustment & Payout Workbench

LedgerOps manages partner payout adjustment requests, internal operational review workflows, account balances, and payment processor settlement callbacks.

## Quick Start

```bash
bun install
bun run db:seed
bun run dev
```

Open [http://localhost:3001](http://localhost:3001) to access the application:

- **Partner Portal**: [http://localhost:3001/partner](http://localhost:3001/partner)
- **Ops Review Queue**: [http://localhost:3001/ops](http://localhost:3001/ops)

Run the test suite:

```bash
bun run test
```

## Architecture Overview

- **Frontend**: Next.js (App Router) + React + Tailwind CSS + shared UI primitives (`packages/ui`)
- **API Layer**: Next.js Route Handlers + Zod validation
  - External Partner API (v1): `GET/POST /api/v1/adjustments`, `GET /api/v1/adjustments/:id`, `GET /api/v1/accounts`
  - Internal Ops API: `GET /api/internal/adjustments`, `POST /api/internal/adjustments/:id/decision`
  - Settlement Webhook Receiver: `POST /api/webhooks/settlement`
- **Database**: SQLite (`@libsql/client`) + Drizzle ORM (`packages/db`) with SQL migrations in `packages/db/src/migrations`
- **Testing**: Vitest (`tests/`)

## Seeded Local Personas

Use the session switcher in the top header (or pass the `x-user-id` request header for API calls) to switch between seeded accounts:

| User ID | Name | Role | Organization |
| --- | --- | --- | --- |
| `user_partner_acme` | Sofia Mendez | `partner_agent` | Acme Logistics (`org_acme`) |
| `user_partner_globex` | Daniel Park | `partner_agent` | Globex Retail (`org_globex`) |
| `user_ops_1` | Elena Vance | `ops_reviewer` | LedgerOps Internal |
| `user_ops_2` | Marcus Cole | `ops_reviewer` | LedgerOps Internal |
| `user_admin` | Priya Nair | `admin` | LedgerOps Internal |

## Project Structure

```text
.
├── apps/
│   └── web/                  # Next.js App Router app, API routes, and domain services
├── packages/
│   ├── db/                   # Drizzle schema, SQL migrations, and seed script
│   ├── ui/                   # Shared UI components and styles
│   └── config/               # Shared TypeScript configuration
├── tests/                    # Vitest contract and integration tests
├── AGENTS.md                 # Engineering and agent guidelines
└── TICKET.md                 # Current sprint ticket
```

## Available Scripts

- `bun run dev` — Start the Next.js development server on port 3001
- `bun run build` — Build all workspace packages and Next.js app
- `bun run test` — Run the Vitest suite
- `bun run db:generate` — Generate a new Drizzle SQL migration from schema changes
- `bun run db:migrate` — Apply pending Drizzle SQL migrations
- `bun run db:seed` — Run migrations and reset local database with sample data
- `bun run check-types` — Run TypeScript type checks across the monorepo
- `bun run check` — Run Biome / Ultracite lint and formatting checks
- `bun run fix` — Auto-fix formatting and lint issues
