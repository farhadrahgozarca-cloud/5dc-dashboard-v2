# 0009. Database conventions in a shared Supabase project

Status: Accepted

## Context

The owner chose to put the database in the existing `peter-dashboard` Supabase project. That project
already holds the `reporting_log` table and the `reporting-log-webhook` function, which we must never
touch. We also have no Docker on the build machine, but every migration must be tested before it
reaches the remote project.

## Decision

- **Our own schemas only.** Everything we build lives in `ingest`, `config`, `core`, `derived`, `ads`,
  `app`, `ops` and `api`. We never create anything in `public` and never change project wide settings
  or global default privileges.
- **Deny by default.** Every table has row level security on and no policies. `anon` and
  `authenticated` have no table grants and cannot run our internal functions. Only the service role
  (server code) reads and writes. The web app will call `api` functions only (ADR 0008).
- **One helper keeps tables consistent.** `ops.apply_table_conventions()` turns on row level security,
  sets grants, adds the `updated_at` trigger and adds standard column comments. Every migration that adds
  a table ends by calling it. It also revokes `EXECUTE` on our functions from `PUBLIC`, because per
  schema default privileges cannot remove that database wide grant.
- **Every table and column has a comment.** `docs/DATA_DICTIONARY.md` is generated from them. CI fails
  when the file is out of date.
- **Money is whole cents** in `bigint`. No `float` or `money` types. Times are `timestamptz`.
- **Config seed is a migration**, not `seed.sql`, so the remote project gets exactly the same rows. It is
  safe to run twice.
- **Migrations are tested in memory.** `packages/db-tests` runs every migration and every pgTAP test in
  PGlite (Postgres compiled to WebAssembly) with small stubs for the Supabase roles and `auth` schema.
  No Docker and no network needed.
- **Remote migrations go through the Supabase MCP `apply_migration` tool.** It records its own version
  numbers, so local file names are renamed to match the remote versions right after applying.

## Consequences

- The Supabase "RLS enabled, no policy" advisor note shows for every table. This is intended: no
  direct table access is allowed. The "unused index" notes clear once real data and queries arrive.
- PGlite is close to real Postgres but not identical. The CI `database` job also runs the pgTAP tests
  on the Supabase CLI local stack, and Phase 2 checks the remote with read only queries.
- Raw event partitioning, `pg_cron`, `pg_net` and `pgmq` are left for Phase 2, when ingestion needs
  them.
- `core.contact_identities` is unique on (contact, kind, value), not on (kind, value), because two GHL
  contacts can share an email. The engine decides matches, not the database.
