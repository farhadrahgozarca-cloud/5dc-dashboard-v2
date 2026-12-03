# Architecture

## The big picture

```mermaid
flowchart LR
  GHL[GHL workflows] -->|webhook| IG[ingest-ghl]
  WHOP[Whop] -->|signed webhook| IW[ingest-whop]
  ZAP[Zapier] -->|webhook| IZ[ingest-zapier]
  subgraph Supabase
    IG --> RAW[(ingest.raw_events)]
    IW --> RAW
    IZ --> RAW
    RAW --> PE[process-events]
    PE --> CORE[(core.*)]
    CFG[(config.*)] --> RC[recompute]
    CORE --> RC
    RC --> DER[(derived.*)]
    DER --> API[api.* RPCs]
    CORE --> API
    CRON[pg_cron] --> PE
    CRON --> RC
  end
  API --> WEB[Next.js on Vercel]
  WEB --> USERS[Exec, Affiliate Manager, Partners, Peter's team]
  PE -. errors .-> OPS[(ops.errors)]
  WEB -. errors .-> OPS
```

## How data moves

1. A webhook hits an Edge Function. The function checks the secret or signature, saves the raw body to
   `ingest.raw_events`, and answers fast. It does no business logic.
2. `process-events` reads new raw events in batches, validates them with Zod, and maps them into
   `core` tables (contacts, events, payments, refunds). Bad events go to a dead letter table with the
   reason. Unclear matches go to a review queue.
3. `recompute` runs the engine for each launch: attribution, points, leaderboard, commission and
   payouts. It writes the results to `derived` tables in one transaction.
4. The web app only calls `api.*` functions. Each function reads the user's role from the login token
   and returns only what that role may see. Masking of names, emails and phones happens in SQL.

## Database schemas

| Schema    | What it holds                                                    |
| --------- | ---------------------------------------------------------------- |
| `ingest`  | Raw webhook bodies exactly as received, and dead letters.        |
| `config`  | Launches, products, plans, multiplier windows, prizes, settings. |
| `core`    | Clean contacts, partners, events, payments and refunds.          |
| `derived` | Engine output. Rebuilt by `recompute`.                           |
| `ads`     | Paid ads rows and spend.                                         |
| `app`     | Dashboard users, roles and the audit log.                        |
| `ops`     | Job runs, alerts and the review queue.                           |
| `api`     | The only schema the web app can call. Functions and views only.  |

Every table and column is described in [DATA_DICTIONARY.md](DATA_DICTIONARY.md). The conventions are in
[ADR 0009](adr/0009-database-conventions.md).

## Where code runs

| Part              | Runs on                 | Why                                          |
| ----------------- | ----------------------- | -------------------------------------------- |
| Webhook ingest    | Supabase Edge Functions | Short jobs, close to the database.           |
| Event processing  | Supabase Edge Functions | Short batches.                               |
| Recompute         | Supabase (see ADR 0003) | Owner choice. Heavy steps may move into SQL. |
| Web app and login | Vercel                  | Next.js hosting.                             |
| Scheduled jobs    | pg_cron                 | Built into Postgres.                         |

## Security basics

- Row level security is on for every table and denies by default.
- Only the `api` schema is exposed through the Supabase API.
- The service role key is used only on the server. A CI check fails the build if it could reach the browser.
- Webhook secrets live in Supabase Edge Function secrets.
