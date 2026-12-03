# 0006. Money comes only from Whop webhooks

Status: Accepted

## Context

All sales go through one Whop company. There is no Whop API access. GHL also logs purchase events,
which act as hints that link a payment to a GHL contact.

## Decision

- Payment and refund amounts come only from Whop webhooks.
- A payment belongs to the GHL contact on the matching purchase hint (same receipt ID). With no hint
  yet, it matches by Whop user ID, then email key, then phone key. When the hint arrives later, the
  payment moves to that contact.
- There is no reconcile job against the Whop API. A daily check flags payments with no hint and hints
  with no payment.

## Consequences

- If Whop misses a webhook, the payment is missing until Whop retries. The daily check makes this visible.
- Balance payments have no product ID yet. Until they do, they are classified by the GHL event name, as
  in legacy.
