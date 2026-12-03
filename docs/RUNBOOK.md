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
