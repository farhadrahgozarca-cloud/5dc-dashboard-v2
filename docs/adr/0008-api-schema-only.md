# 0008. The web app calls only the `api` schema

Status: Accepted

## Context

The legacy page gave every visitor every row. Partners must see only their own numbers, and only Exec
may see customer emails and phones.

## Decision

- Only the `api` schema is exposed through the Supabase API.
- Each `api` function reads the role and partner code from the login token and filters and masks in SQL.
- All other schemas deny access by default through row level security.

## Consequences

- Per role tests in pgTAP and Playwright prove what each role can and cannot see.
