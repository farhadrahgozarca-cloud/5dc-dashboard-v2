# Webhooks

Three sources send data in. Each has its own Edge Function and its own secret.

| Source | Endpoint (POST)                                                       | What it sends                                   | How it is checked                  |
| ------ | --------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------- |
| GHL    | `https://vnilejvcagfovvltfvqd.supabase.co/functions/v1/ingest-ghl`    | Registrations, attendance, purchase hints, tags | `x-webhook-secret` header          |
| Whop   | `https://vnilejvcagfovvltfvqd.supabase.co/functions/v1/ingest-whop`   | Payments and refunds. The only source of money. | Whop signature (Standard Webhooks) |
| Zapier | `https://vnilejvcagfovvltfvqd.supabase.co/functions/v1/ingest-zapier` | Paid ads rows, attendance, soft apps, others    | `x-webhook-secret` header          |

## How it works

1. The function checks the method, the rate limit (50 requests per second per source and IP), the size
   (1 MB at most) and the secret or signature.
2. It saves the raw body in `ingest.raw_events` and answers at once. It does no other work.
3. Every 10 seconds `pg_cron` checks for waiting events. Only when there are some, it calls the
   `process-events` function, which maps each event into the clean tables.
4. A failed event is retried after 1 min, 5 min, 15 min, 1 h and 6 h. After 6 failed tries it moves to
   `ingest.dead_letters` and a critical alert opens. A body that can never be valid goes there at once.

Each source has a switch, `ingest.sources.is_processing_enabled`. Zapier is on. GHL and Whop stay off
until their mappers are written from real samples. Until then their events wait safely in the inbox and
are processed when the switch goes on.

## Answers

| Code | Meaning                                                                     | Sender should  |
| ---- | --------------------------------------------------------------------------- | -------------- |
| 202  | Accepted and stored.                                                        | Move on        |
| 200  | Duplicate. This event was stored before. Nothing changed.                   | Move on        |
| 400  | Not JSON, or the Zapier envelope is wrong. The message names the field.     | Fix and resend |
| 401  | Wrong or missing secret, bad signature, or a Whop timestamp over 5 min old. | Check secret   |
| 405  | Not a POST.                                                                 | Use POST       |
| 413  | Body over 1 MB.                                                             | Split it       |
| 429  | Rate limit.                                                                 | Retry later    |
| 503  | Database down, or no secret set up yet for this source.                     | Retry later    |

Every answer has an `x-request-id` header. The same id is in the function log line and in
`ingest.raw_events.request_id`. Send your own `x-request-id` to trace a request end to end.

## Rules

- Never guess a field path. Capture a real sample first.
- Redact names, emails and phones, then save the sample in `docs/payload-samples/`.
- Write the Zod schema from the sample in `packages/schemas`.
- Only these headers are kept: `content-type`, `content-length`, `user-agent`, `webhook-id`,
  `webhook-timestamp`, `x-request-id`. Secrets and signatures are never stored.

## Secrets

Secrets live in Supabase Vault, never in Git or in a table. Read or change them in the Supabase
dashboard: Project Settings, Vault.

| Vault name                  | Used by                                       |
| --------------------------- | --------------------------------------------- |
| `5dc_ghl_webhook_secret`    | `ingest-ghl`, sent by GHL                     |
| `5dc_zapier_webhook_secret` | `ingest-zapier`, sent by Zapier               |
| `5dc_whop_webhook_secret`   | `ingest-whop`, copied from the Whop dashboard |
| `5dc_cron_secret`           | `process-events`, sent by `pg_cron`           |
| `5dc_project_url`           | `pg_cron`, to find the functions              |

To rotate a webhook secret without downtime, see `docs/SECURITY.md`.

## GHL

GHL sends one event per workflow action, using a Custom Webhook action with method POST, the endpoint
above, a header `x-webhook-secret` with the value of `5dc_ghl_webhook_secret`, and this body.

```json
{
  "event": "Feeder Webinar Registered",
  "event_id": "",
  "occurred_at": "<date and time of the trigger, from the GHL merge field picker>",
  "promo_launch": "<the Promo launch custom field, from the GHL merge field picker>",
  "contact": {
    "ghl_id": "{{contact.id}}",
    "email": "{{contact.email}}",
    "am_id": "{{contact.am_id}}",
    "subid1": "{{contact.subid1}}",
    "subid2": "{{contact.subid2}}",
    "subid3": "{{contact.subid3}}",
    "utm_source": "{{contact.utm_source}}",
    "utm_campaign": "{{contact.lastAttributionSource.utmCampaign}}",
    "utm_medium": "{{contact.lastAttributionSource.utmMedium}}"
  },
  "purchase": {
    "receipt_id": "",
    "amount": ""
  }
}
```

- `event` is the event name the legacy sheet used, such as `Feeder Webinar Registered` or
  `5-Day Challenge Attended - Day 1`. The event map (`ingest.event_map`) sorts names into targets.
- `purchase` is only for purchase actions. Leave it out elsewhere.
- This template is a draft. The values in angle brackets must be picked in GHL. After the first test
  run we save the real body (redacted) in `docs/payload-samples/` and write the GHL schema from it.

Duplicate check: `event_id` when sent. Otherwise SHA-256 of GHL ID, event name, time to the minute,
receipt ID and amount. A body without `event` is keyed by its own hash, so it is still captured.

### Known GHL merge fields

| Field                                           | Meaning      |
| ----------------------------------------------- | ------------ |
| `{{contact.am_id}}`                             | Partner code |
| `{{contact.subid1}}`, `subid2`, `subid3`        | Sub IDs      |
| `{{contact.utm_source}}`                        | UTM source   |
| `{{contact.lastAttributionSource.utmCampaign}}` | UTM campaign |
| `{{contact.lastAttributionSource.utmMedium}}`   | UTM medium   |

Not every page and funnel name is available in the workflows. Timestamps use the GHL location time zone.
Times without an offset are read as UK time (Europe/London), like legacy.

## Whop

1. In the Whop dashboard, add a webhook with the endpoint above. Use the sandbox first.
2. Copy its secret into Vault as `5dc_whop_webhook_secret`.
3. Send test events from Whop.

The function checks the Standard Webhooks signature (`webhook-id`, `webhook-timestamp`,
`webhook-signature`) and refuses timestamps more than 5 minutes off. Duplicate check: the `webhook-id`.

Open point: a secret that starts with `whsec_` is base64 decoded before use. Any other secret is used as
plain text. The first sandbox event confirms which one Whop uses.

## Zapier

Use a "Webhooks by Zapier" POST step with the endpoint above, payload type JSON, and a header
`x-webhook-secret` with the value of `5dc_zapier_webhook_secret`. Send one event, or an array of up to
500 events in one request.

```json
{
  "event_type": "ad_daily_stat",
  "idempotency_key": "optional, any unique text",
  "occurred_at": "optional",
  "promo_launch": "5DC Nov 2026",
  "data": {}
}
```

Duplicate check: `idempotency_key` when sent. Otherwise SHA-256 of `event_type` and `data`.
`promo_launch` must match a launch's GHL label. Attendance rows without it go to the current launch, as in
legacy. Other rows without it go to the review queue.

| `event_type`           | `data` fields                                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ad_daily_stat`        | `date` (YYYY-MM-DD), `campaign_name`, `spend` (like 12.34 or $1,234.56), `impressions`, `link_clicks`. Optional: `campaign_id`, `adset_name`, `adset_id`, `ad_name`, `ad_id`. |
| `webinar_attendance`   | `session` (Feeder, Encore 1 or Encore 2), `attended_at`. Optional: `ghl_id`, `email`, `name`.                                                                                 |
| `challenge_attendance` | `event` (like Day 1, or Breakout Session), `attended_at`. Optional: `ghl_id`, `email`, `name`.                                                                                |
| `soft_app`             | `submitted_at`. Optional: `ghl_id`, `email`, `name`, `answers` (an object).                                                                                                   |
| `generic_event`        | `event_name`. Optional: `ghl_id`, `email`, `data` (an object; fields named like email, phone or name are dropped).                                                            |
| `smoke_test`           | Any object, even `{}`. Stored and ignored. Use it to check the endpoint after a deploy.                                                                                       |

- An ad row is updated in place when the same ad and day comes again. An older replay never overwrites
  newer numbers.
- Attendees are matched to a contact by GHL ID, then by the first contact with that email.
  Rows with neither are skipped, like legacy.
- Breakout Session rows are counted by name only, like legacy.
- An unknown `event_type` is stored, marked `unmapped` and added to the review queue.
