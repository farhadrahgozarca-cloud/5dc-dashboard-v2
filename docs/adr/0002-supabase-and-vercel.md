# 0002. Supabase for data, Vercel for the web app

Status: Accepted

## Context

The legacy dashboard runs in the browser and downloads every row, customer data included. We need a
real database, server side rules, logins and per role access.

## Decision

- A new Supabase project holds the database, login, webhook functions and scheduled jobs.
- The existing `peter_dashboard` project is never read, written or deleted.
- The Next.js app runs on Vercel at the owner's custom domain.
- Sentry collects errors from both sides.

## Consequences

- Webhook URLs point at Supabase. The web app never handles raw webhooks.
- Backups and point in time recovery depend on the Supabase plan. The owner decides on cost.
