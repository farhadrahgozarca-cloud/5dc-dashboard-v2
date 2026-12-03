# 0010. Ingestion pipeline: the raw inbox is the queue

Status: Accepted

## Context

Webhooks must be answered fast and never lost. Processing can fail (a bad payload, a database hiccup) and
must be retried without double counting. The brief suggested a queue such as pgmq. We share the
`peter-dashboard` project with things we must not touch, have no Docker, and want as few moving parts as
possible.

## Decision

- **The raw inbox is the queue.** `ingest.raw_events` already holds every event once per source and key.
  It also has a status, an attempt count, a next try time and a hold time. The processor claims due
  events with `FOR UPDATE SKIP LOCKED`, so two runs never take the same event. No pgmq.
- **Retries with backoff.** 1 min, 5 min, 15 min, 1 h, 6 h. After 6 failed tries the event is dead,
  goes to `ingest.dead_letters` and opens a critical alert. A body that fails validation is dead at once,
  because retrying cannot fix it.
- **One transaction per event.** The mapper's writes and the status change commit together. A crash in
  the middle leaves nothing half written, and the hold time lets the next run pick the event up again.
- **A switch per source.** `ingest.sources.is_processing_enabled`. A source is switched on only when its
  mapper exists, written from real samples. Until then its events are kept and wait.
- **Scheduling.** `pg_cron` runs every 10 seconds and calls the `process-events` function through `pg_net`
  only when events are due, so an idle system makes no function calls. A run stops taking new work after
  40 seconds. Runs may overlap; `SKIP LOCKED` keeps them apart.
- **Direct database connection.** The functions connect with `SUPABASE_DB_URL` (set by Supabase for every
  function) and call SQL functions in our schemas. They never use the service role key or the REST API,
  so our schemas stay unexposed.
- **Secrets in Vault.** Webhook secrets and the scheduler secret are Vault secrets read by
  security definer functions that only the service role may call. Each webhook source accepts a current
  and a `_next` secret, so rotation needs no downtime.
- **Bundled functions.** The function code lives in `packages/ingest` and is tested with Vitest and
  PGlite. esbuild bundles each function into one ASCII file in `supabase/functions/`, keeping only `zod`
  and `postgres` as `npm:` imports. The bundles are committed so they deploy as they are. CI fails if
  they are out of date.

## Consequences

- `pg_net` and `pg_cron` are now enabled on the project. Both are standard Supabase extensions. Our job
  is named `5dc-process-events`; no other job is touched.
- postgres.js encodes a parameter typed as `jsonb` a second time. JSON parameters are therefore cast as
  `$n::text::jsonb`. A test checks every query for this, because PGlite does not show the problem.
- Processing delay is about 10 seconds. That is far below the dashboard's needs.
- If volume ever outgrows one table, pgmq can replace the claim step without changing the receivers.
