# Webhooks

Three sources send data in. Each has its own Edge Function and its own secret.

| Source | Function        | What it sends                                   | How it is checked      |
| ------ | --------------- | ----------------------------------------------- | ---------------------- |
| GHL    | `ingest-ghl`    | Registrations, attendance, purchase hints, tags | Shared secret header   |
| Whop   | `ingest-whop`   | Payments and refunds. The only source of money. | Whop webhook signature |
| Zapier | `ingest-zapier` | Anything else, such as paid ads rows            | Shared secret header   |

## Rules

- Never guess a field path. Capture a real sample first.
- Redact names, emails and phones, then save the sample in `docs/payload-samples/`.
- Write the Zod schema from the sample in `packages/schemas`.
- The function saves the raw body and answers fast. Processing happens later.

## Known GHL merge fields

| Field                                           | Meaning      |
| ----------------------------------------------- | ------------ |
| `{{contact.am_id}}`                             | Partner code |
| `{{contact.subid1}}`, `subid2`, `subid3`        | Sub IDs      |
| `{{contact.utm_source}}`                        | UTM source   |
| `{{contact.lastAttributionSource.utmCampaign}}` | UTM campaign |
| `{{contact.lastAttributionSource.utmMedium}}`   | UTM medium   |

Not every page and funnel name is available in the workflows. Timestamps use the GHL location time zone.

The Paid Ads rows include Campaign Name, Adset Name, Ad Name, Campaign ID, Adset ID and Ad ID.

Endpoint URLs and setup steps come in Phase 2.
