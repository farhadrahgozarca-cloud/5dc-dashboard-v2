# 0002. Supabase for data, Vercel for the web app

Status: Accepted

## Context

The legacy dashboard runs in the browser and downloads every row, customer data included. We need a
real database, server side rules, logins and per role access.

## Decision

- The Supabase project `peter-dashboard` in Mehdi's org holds the database, login, webhook functions and
  scheduled jobs. The owner chose this project over a new one.
- That project already has the `reporting_log` table and the `reporting-log-webhook` function. We never
  read, change or delete them. All our objects live in our own schemas.
- The Next.js app runs on Vercel at its `vercel.app` address. No custom domain for now.
- There is no Sentry. Errors go to Vercel and Supabase logs and to `ops` tables shown in the admin area.

## Consequences

- Webhook URLs point at Supabase. The web app never handles raw webhooks.
- Our migrations must not touch objects we did not create. Exposed API schemas are only ever added to,
  never removed, so the existing function keeps working.
- Backups and point in time recovery depend on the Supabase plan. The owner decides on cost.
