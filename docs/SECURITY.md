# Security

## Secrets

- No secret ever goes into Git. gitleaks runs in CI on every push.
- `reference/` and `fixtures/private/` are gitignored. They hold password hashes, sheet links and customer data.
- Web app secrets live in Vercel environment variables. Webhook secrets live in Supabase Edge Function secrets.
- The Supabase service role key is used only on the server. `pnpm check:client-secrets` fails the build if it could reach the browser.

## Customer data

- Only super admin, Exec and Peter's team users can see customer emails and phones. Masking happens in SQL, not in the browser.
- Logs and payload samples are redacted before they are saved.
- Partners see their own customers as "First L." only.

## Access

- Public sign up is off. Admins create users by hand.
- Exec and super admin users use a second factor from an authenticator app.
- Row level security is on for every table and denies by default.

## Web app

- Security headers on every response: HSTS, a Content Security Policy, frame blocking, no sniffing,
  a strict referrer policy and a locked down permissions policy.
- Search engines are told not to index the site.

## Reporting a problem

Tell the owner directly. Do not open a public issue for a security problem.
