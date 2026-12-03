# 0004. One pure TypeScript engine for Node and Deno

Status: Accepted

## Context

The rules must run in Vitest (Node), in Edge Functions (Deno) and in the parity harness.

## Decision

`packages/engine` is plain TypeScript with no Node or Deno specific APIs. Imports use explicit `.ts`
file extensions so Deno can load the files as they are.

## Consequences

- No npm runtime dependencies in the engine.
- Each helper is a direct port of the legacy code, with a test per rule.
