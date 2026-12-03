# Business rules

This file explains the rules in plain English. The code in `packages/engine` is the source of truth,
and it follows the legacy dashboard exactly. Phase 3 fills in each rule with its test name.

## Products and money (owner answers, Dec 2026)

- All sales go through one Whop company. Money comes only from Whop webhooks.
- General Ticket and VIP upgrade sales are not tickets and earn no commission. Same as legacy.
- The bundle is plan `plan_dKB1eKV0WyQSm` at $37.
- Balance payments have no product ID yet. They are recognised by the GHL event name, as in legacy.
- `plan_GQeZEMNjCEsuy` and `plan_N7SAl3mBic89j` are for the Paid funnel only.
- The product and plan list below comes from the "Whop Products" tab (read Dec 3, 2026). It becomes seed data in Phase 1.

### Products and plans

| Product ID           | What it is                    | Plans                                                                                                    | Legacy group             |
| -------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------ |
| `prod_m6GsbVIqmVq6c` | VIP Ticket                    | Affiliate: `plan_qTTVkyXVqJDz3`, `plan_Td41mALVdC8Gi`, `plan_TMEilHHWmVtoJ`, bundle `plan_dKB1eKV0WyQSm` | VIP                      |
|                      |                               | Paid: `plan_GQeZEMNjCEsuy`, `plan_N7SAl3mBic89j`, archived bundle `plan_2iGsKEprQxgop`                   | VIP                      |
| `prod_e6HR8Phg4ARrS` | $10 Bring a Friend            | `plan_JUAsOJacA8JdU`                                                                                     | VIP                      |
| `prod_vyRvRaVu1tQVa` | General Ticket, $27           | `plan_5zvpRy1XZpmHG`                                                                                     | Front end, no commission |
| `prod_dvZPSUXj3ZkUX` | VIP Ticket Upgrade            | `plan_ChL2PgfkTcn1T`                                                                                     | Front end, no commission |
| `prod_xdMApHFQfTWT3` | Initiate Deposit, $497        | `plan_8MSvX9PruASFp`                                                                                     | Back end                 |
| `prod_bNepcuD5jlpaj` | Master Deposit, $497          | `plan_XWvcWwaPoBVws`                                                                                     | Back end                 |
| `prod_iEJCBdJJP58kP` | Council Deposit, $4,997       | `plan_AHqg7uL19rgSL`                                                                                     | Back end                 |
| `prod_tANzGiWNWLc6D` | Re-sits (QAFC $497, EMF $997) | `plan_0OijCtT9RpWKN`, `plan_xLlTIItw8Gxx3`                                                               | Back end                 |

The VIP, back end and paid plan lists match the legacy settings exactly.

- Times use the GHL location time zone.

## Roles

| Role              | Who                     | Sees                                                             |
| ----------------- | ----------------------- | ---------------------------------------------------------------- |
| Super admin       | farhad@tritongrowth.com | Everything Exec sees, plus user management and admin tools.      |
| Exec              | `exec`                  | Every tab, including customer emails and phones.                 |
| Peter's team      | `petersage`             | The Exec view, including customer emails and phones.             |
| Affiliate Manager | `affmanager`            | Overview, Partner List and Leaderboard, as in legacy.            |
| Partner           | Partner code            | Only their own stats, assets, payouts and the FAQ, as in legacy. |

The owner creates every user by hand. Nobody is invited by email.

## Known differences between the brief and the legacy code

The owner chose to keep the legacy behaviour for numbers 1 to 11. Number 12 follows legacy under ADR 0005 and waits for the owner to confirm.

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
| 12  | Attendance launch   | Attendee and challenge rows with no launch label count for the current launch. Legacy skips them only when a different launch is set. Brief 8.5 says to review them.   |

## Approved changes from legacy

| Change                | Why                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------- |
| Exact refund matching | Whop refunds name the payment they refund. The new system uses that link directly.       |
| FAQ time wording      | The FAQ said Eastern Time. The code and the rules card use UK time. The FAQ now says UK. |

## Assumptions waiting for the owner

These are set in the Nov 2026 config. Each is easy to change in one row.

| Topic              | What we assumed                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Refund window end  | Ends 17 Dec 2026 at 00:00 UK time, so refunds on 16 Dec still count (the FAQ says "through December 16").            |
| Archived paid plan | `plan_2iGsKEprQxgop` (archived Paid funnel bundle) is not a paid media plan, to match the legacy `paidPlanIds` list. |
| Extra roles        | `super_admin` (Exec plus user management) and `team` (Peter's team, sees the Exec view) are separate roles.          |

## Final Nov 2026 results

The legacy system produces the final Nov 2026 standings and payouts. Front end sales, back end sales
and the No Source attribution (shared between partners by their number of registrations) need manual
approval by Peter's team and their accounting team.
