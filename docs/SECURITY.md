# Security

## Secrets

- No secret ever goes into Git. gitleaks runs in CI on every push.
- `reference/` and `fixtures/private/` are gitignored. They hold password hashes, sheet links and customer data.
- Web app secrets live in Vercel environment variables. Webhook and scheduler secrets live in Supabase
  Vault (names in `docs/WEBHOOKS.md`). Only the service role can call the functions that read them.
- Webhooks: a wrong secret or signature gets 401 and nothing is stored. Secret and signature headers are
  never stored or logged. Whop signatures older than 5 minutes are refused.
- The Supabase service role key is used only on the server. `pnpm check:client-secrets` fails the build if it could reach the browser.

### Rotating a webhook secret

1. In Vault, add the new value as `<name>_next`, for example `5dc_ghl_webhook_secret_next`.
   Both values now work (within a minute, as functions cache secrets for 60 seconds).
2. Change the secret in GHL, Zapier or Whop.
3. Put the new value in `<name>` and delete `<name>_next`.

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
