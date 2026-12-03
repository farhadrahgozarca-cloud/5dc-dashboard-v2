# 0003. Recompute runs on Supabase

Status: Accepted, to be measured in Phase 3

## Context

Recompute runs attribution, points, leaderboard and payouts for a whole launch. Nov 2026 has about
150,000 log rows. The next promo may reach 200,000.

Supabase Edge Functions allow about 2 seconds of CPU time per request and 256 MB of memory on every
plan. Wall clock time is 150 seconds on the free plan and 400 seconds on paid plans. Waiting on the
database does not count as CPU time.

The owner chose to keep recompute off Vercel for now.

## Decision

- Recompute is orchestrated by an Edge Function and triggered by pg_cron.
- Set based steps (dedupe, grouping, counting, sums) run as SQL functions inside Postgres, where the
  CPU limit does not apply.
- Only the steps that need row by row logic run in the Edge Function, in chunks that stay under the
  CPU limit.
- Phase 3 measures CPU time on a full Nov 2026 snapshot and reports the numbers.

## Consequences

- Some engine rules will exist twice: in TypeScript and in SQL. Parity tests cover both.
- If the measured CPU time does not fit, the fallback is to move recompute to a Vercel Node function.
  That needs the owner's OK and may need a paid Vercel plan.
