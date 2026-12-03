# Business rules

This file explains the rules in plain English. The code in `packages/engine` is the source of truth,
and it follows the legacy dashboard exactly. Phase 3 fills in each rule with its test name.

## Products and money (owner answers, Dec 2026)

- All sales go through one Whop company. Money comes only from Whop webhooks.
- General Ticket and VIP upgrade sales are not tickets and earn no commission. Same as legacy.
- The bundle is plan `plan_dKB1eKV0WyQSm` at $37.
- Balance payments have no product ID yet. They are recognised by the GHL event name, as in legacy.
- `plan_GQeZEMNjCEsuy` and `plan_N7SAl3mBic89j` are for the Paid funnel only.
- The full product and plan list comes from the "Whop Products" tab. It is loaded as seed data in Phase 1.
- Times use the GHL location time zone.

## Known differences between the brief and the legacy code

The owner chose to keep the legacy behaviour for numbers 1 to 11.

| #   | Topic               | What legacy does                                                                                                                                                       |
| --- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Duplicate payments  | Rows with no receipt ID also count as duplicates when the email (or GHL ID), the minute and the amount match.                                                          |
| 2   | Refund matching     | Purchases of the contact and of other contacts with the same email form one pool. It picks the same amount, then the latest. A non VIP refund can cancel a VIP ticket. |
| 3   | Balance payments    | Recognised by the GHL event name, not by plan ID.                                                                                                                      |
| 4   | Leaderboard opt ins | Counts only contacts whose first registration earned points. Partner List "Registrants" counts all.                                                                    |
| 5   | Commission          | Only VIP product sales earn front end commission.                                                                                                                      |
| 6   | Off board partners  | Affiliates not on the leaderboard get no Leaderboard tab.                                                                                                              |
| 7   | Attendance matching | KPI cards match by GHL ID, then by the first contact with that email. Tags and the Attended filter match by GHL ID or email.                                           |
| 8   | Previous VIP buyers | Rows whose date is not in `YYYY-MM-...` format are skipped.                                                                                                            |
| 9   | Rule 13 "VIP buyer" | Also counts a non refund row whose event name contains "vip ticket", even with no amount.                                                                              |
| 10  | Time zones          | Legacy treats UK clock time as UTC. The new system uses real time zones. Results are the same for Nov 2026.                                                            |
| 11  | Bundle detection    | Legacy finds the bundle by the $36.99 amount. New data uses plan `plan_dKB1eKV0WyQSm` at $37. Legacy imports keep the amount rule so parity holds.                     |

## Approved changes from legacy

| Change                | Why                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------- |
| Exact refund matching | Whop refunds name the payment they refund. The new system uses that link directly.       |
| FAQ time wording      | The FAQ said Eastern Time. The code and the rules card use UK time. The FAQ now says UK. |

## Final Nov 2026 results

The legacy system produces the final Nov 2026 standings and payouts. Front end sales, back end sales
and the No Source attribution (shared between partners by their number of registrations) need manual
approval by Peter's team and their accounting team.
