# 0001. Monorepo with pnpm and Turborepo

Status: Accepted

## Context

The web app, the Edge Functions and the parity tests all need the same business rules and the same
schemas. Copying code between them would let the numbers drift apart.

## Decision

One repo. pnpm workspaces hold `apps/*` and `packages/*`. Turborepo runs build, lint, typecheck and
test in the right order and caches results. TypeScript is pinned to one version everywhere.

## Consequences

- One `pnpm check` covers the whole project.
- Packages ship TypeScript source, not built files. Next.js and Vitest compile them directly.
