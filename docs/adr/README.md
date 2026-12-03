# Architecture Decision Records

Each file records one decision: the context, the choice, and what follows from it.
Add a new file for a new decision. Do not rewrite old ones. Mark them "Replaced by" instead.

| ADR                                              | Title                                                | Status                   |
| ------------------------------------------------ | ---------------------------------------------------- | ------------------------ |
| [0001](0001-monorepo-pnpm-turborepo.md)          | Monorepo with pnpm and Turborepo                     | Accepted                 |
| [0002](0002-supabase-and-vercel.md)              | Supabase for data, Vercel for the web app            | Accepted                 |
| [0003](0003-recompute-on-supabase.md)            | Recompute runs on Supabase                           | Accepted, to be measured |
| [0004](0004-shared-pure-ts-engine.md)            | One pure TypeScript engine for Node and Deno         | Accepted                 |
| [0005](0005-legacy-wins-on-numbers.md)           | The legacy engine wins on every number               | Accepted                 |
| [0006](0006-money-from-whop-webhooks-only.md)    | Money comes only from Whop webhooks                  | Accepted                 |
| [0007](0007-usernames-without-email-provider.md) | Usernames and admin set passwords, no email provider | Accepted                 |
| [0008](0008-api-schema-only.md)                  | The web app calls only the `api` schema              | Accepted                 |
| [0009](0009-database-conventions.md)             | Database conventions in a shared Supabase project    | Accepted                 |
| [0010](0010-ingestion-pipeline.md)               | Ingestion pipeline: the raw inbox is the queue       | Accepted                 |
