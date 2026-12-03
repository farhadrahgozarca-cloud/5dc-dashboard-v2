# Changelog

All notable changes, newest first.

## Unreleased

### Phase 2: ingestion

- Three webhook functions (GHL, Whop, Zapier) on `peter-dashboard`. They check the secret or Whop
  signature, rate limit, size and JSON, store the raw body and answer at once.
- Duplicates are answered with 200 and stored once. Bad secrets get 401 and store nothing.
- A processor function, run by `pg_cron` every 10 seconds only when work is waiting, with retries,
  backoff, dead letters, alerts and a review queue.
- Zapier mappers for paid ads rows, webinar and challenge attendance, Breakout Session, soft apps and
  other events. GHL and Whop events are kept until their mappers are written from real samples.
- Webhook secrets in Supabase Vault, with a second secret for rotation without downtime.
- The legacy date reader, plus UK time zone handling for times sent without an offset.
- Zod schemas for the Zapier envelope and each event type.
- Live smoke test on the project: accepted, duplicate, wrong secret and processed as ignored.

### Phase 1: database

- Eight schemas in the `peter-dashboard` Supabase project: ingest, config, core, derived, ads, app, ops, api.
- 60 tables and 1 view, 24 enum types, all with plain English comments.
- Row level security on every table with no direct access for logged in users or visitors.
- Raw webhook events are stored once per source and key, and their body can never change.
- The audit log is append only.
- Config for the 5DC November 2026 launch, copied from legacy, plus the Whop products and plans.
- SQL matching keys for email, phone and name that equal the engine keys on 319 test inputs.
- pgTAP tests run in memory with PGlite, no Docker needed.
- Generated TypeScript types and data dictionary.

### Phase 0: plan and setup

- Monorepo with pnpm workspaces and Turborepo.
- Next.js placeholder app with security headers, a health check and noindex settings.
- Engine package with the legacy normalising helpers and their tests.
- Supabase project folder, docs, ADRs and CI.
