# Changelog

All notable changes, newest first.

## Unreleased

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
