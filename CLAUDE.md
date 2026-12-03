# Project rules for AI agents and contributors

This repo is version 2 of the Peter Sage 5DC affiliate and JV promo dashboard.

## Hard rules

- The database lives in the existing Supabase project `peter-dashboard` (Mehdi's org), by the owner's choice. Everything we build goes in our own schemas.
- In that project, never read from, write to, or delete the existing `reporting_log` table, the `reporting-log-webhook` function, or anything else we did not create. Never change project settings in a way that could break them.
- Never change the legacy system: the Google Sheets, the GHL page that hosts the legacy dashboard, or the legacy HTML.
- `reference/` and `fixtures/private/` are gitignored. They hold password hashes, sheet links and customer data. Never commit them, never copy from them into committed files.
- No secrets in Git. Keys live in environment variables or Supabase Vault.
- The Supabase service role key never reaches the browser. Only `NEXT_PUBLIC_` values may be read in client code.
- No customer PII (emails, phones, names) in Git, logs or payload samples. Redact first.
- No destructive commands without an explicit yes from the owner in chat: DROP, TRUNCATE, `supabase db reset` on a remote project, force push, project deletion.
- Never guess webhook payload field paths. Capture a real sample, redact it into `docs/payload-samples/`, then write the Zod schema.
- The legacy engine wins on every number. Any difference is reported in `docs/BUSINESS_RULES.md`.
- Do not invent business rules. When something is unclear, ask.

## Writing style

Plain English, short sentences. No em dashes or long dashes anywhere, in UI copy, docs or comments.

## Work style

- Build phase by phase. Stop for a "go" after each phase.
- Small Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `ci:`).
- Run `pnpm check` before every commit.
