# 0005. The legacy engine wins on every number

Status: Accepted

## Context

Partners are paid from these numbers. The owner needs the new system to agree with the legacy one.

## Decision

- Port the legacy rules exactly, including their quirks.
- Every known difference between the brief and the legacy code is listed in `BUSINESS_RULES.md`.
  The owner chose to keep the legacy behaviour for all of them.
- One intended difference is approved: Whop refunds match the exact payment they refund.
- A parity report compares old and new on a real snapshot. Any gap is reported, never hidden.
- The legacy system produces the final Nov 2026 standings and payouts, because front end sales,
  back end sales and the No Source attribution need manual approval by Peter's team and accounting.

## Consequences

Some odd rules stay on purpose. They are documented so nobody "fixes" them by accident.
