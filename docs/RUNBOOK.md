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

## Never do these without the owner's yes

DROP, TRUNCATE, `supabase db reset` on the remote project, force push, project deletion.
