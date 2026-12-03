# Runbook

What to do when something goes wrong. Phase 7 fills in every section with exact steps.

## Health checks

- Web app: `GET /api/health` returns `{"status":"ok"}`.
- Database and jobs: a deeper check comes in Phase 7.

## Common problems

| Problem              | First thing to check                                         |
| -------------------- | ------------------------------------------------------------ |
| Numbers look stale   | The last `recompute` run in `ops.job_runs`.                  |
| A sale is missing    | `ingest.raw_events` for the Whop webhook, then dead letters. |
| A webhook is failing | Edge Function logs in Supabase, then `ops` error tables.     |
| A user cannot log in | The user list in the admin area. Reset the password there.   |

## Webhooks and processing

All of these run in the Supabase SQL editor of `peter-dashboard`. See `docs/WEBHOOKS.md` for how the
pipeline works.

**Is anything stuck?**

```sql
select source, status, count(*) from ingest.raw_events group by 1, 2 order by 1, 2;
select kind, severity, count, last_seen_at, message from ops.alerts where resolved_at is null;
```

`received` events of a source whose switch is off are waiting on purpose (GHL and Whop until their
mappers exist).

**Dead letters.** Read the error, fix the cause (a mapper bug, an event map row, a config row), then send
the event back to the queue:

```sql
select d.raw_event_id, d.error, r.source, r.event_type from ingest.dead_letters d
join ingest.raw_events r on r.id = d.raw_event_id where d.resolved_at is null;

-- After the fix, for one event:
update ingest.raw_events set status = 'received', attempts = 0, next_attempt_at = null where id = '<id>';
update ingest.dead_letters set resolved_at = now() where raw_event_id = '<id>';
```

**Smoke test after a deploy.** Sends a `smoke_test` event from inside the database, so the secret never
leaves it. Expect 202 the first time and 200 after that, then status `ignored` within about 10 seconds.

```sql
select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name = '5dc_project_url')
         || '/functions/v1/ingest-zapier',
  headers := jsonb_build_object('content-type', 'application/json', 'x-webhook-secret',
    (select decrypted_secret from vault.decrypted_secrets where name = '5dc_zapier_webhook_secret')),
  body := '{"event_type":"smoke_test","idempotency_key":"smoke-<date>","data":{}}'::jsonb);
-- A few seconds later:
select status_code, content from net._http_response order by id desc limit 1;
```

**Deploying the functions.** Run `pnpm --filter @5dc/ingest build:functions`, commit the bundles, then
deploy each folder in `supabase/functions/` with JWT checks off (the functions check their own secrets).

**Stop processing.** Do not remove the cron job. Switch the source off instead; its events keep arriving and wait:
`update ingest.sources set is_processing_enabled = false where name = '<source>';`

## Changing the database

1. Add a new file in `supabase/migrations/`. Never edit a file that is already applied.
2. If it adds a table, end it with `select ops.apply_table_conventions();` and comment every column.
3. Run `pnpm --filter @5dc/db-tests test` and `pnpm --filter @5dc/db-tests gen:dictionary`.
4. Apply it to `peter-dashboard` (ref `vnilejvcagfovvltfvqd`), never to any other project.
5. Rename the local file to the version the remote recorded, so `supabase migration list` matches.
   If they ever drift, `supabase migration repair` fixes the history table without running SQL.
6. Regenerate `packages/db-types/src/database.ts` for the eight schemas.

## Never do these without the owner's yes

DROP, TRUNCATE, `supabase db reset` on the remote project, force push, project deletion.
