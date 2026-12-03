# Data dictionary

Generated from the database comments by `pnpm --filter @5dc/db-tests gen:dictionary`. Do not edit by hand.
Change a comment in a migration, then run the command again.

## Schemas

| Schema    | What it holds                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| `ingest`  | Raw webhook inbox, sources, event mapping and dead letters. Not exposed to the Data API.                            |
| `config`  | Launches and every rule that used to live in the legacy PS_CONFIG. Not exposed to the Data API.                     |
| `core`    | Clean business records: contacts, partners, opt-ins, sales, refunds and attendance. Not exposed to the Data API.    |
| `derived` | Engine output: attribution, sale facts, contact facts and leaderboard snapshots. Written only by the recompute job. |
| `ads`     | Paid ads daily stats and previous VIP buyers. Not exposed to the Data API.                                          |
| `app`     | Dashboard users, roles and the audit log. Not exposed to the Data API.                                              |
| `ops`     | Job runs, alerts, review queue and shared trigger helpers. Not exposed to the Data API.                             |
| `api`     | Functions only. The single door the web app uses. Each function checks the caller's role.                           |

## Enum types

| Type                        | Values                                                                                                                                                                                                                                                                                                   | Meaning                                                                                                                                   |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `ingest.event_status`       | `received`, `processing`, `processed`, `ignored`, `unmapped`, `failed`, `dead`                                                                                                                                                                                                                           | Processing state of a raw event. dead means it failed 6 times and moved to dead letters.                                                  |
| `ingest.event_target`       | `optin`, `fe_sale_hint`, `be_sale_hint`, `refund_hint`, `webinar_attendance`, `challenge_attendance`, `breakout_attendance`, `soft_app`, `ad_daily_stat`, `previous_vip_buyer`, `partner_upsert`, `generic_event`, `ignore`                                                                              | Which clean table an event is mapped into. Unknown event names become generic_event.                                                      |
| `ingest.match_type`         | `exact`, `regex`, `prefix`                                                                                                                                                                                                                                                                               | How an event map row compares the event name.                                                                                             |
| `ingest.source_name`        | `ghl`, `whop`, `zapier`, `legacy_import`, `admin`                                                                                                                                                                                                                                                        | Where an event came from.                                                                                                                 |
| `config.launch_status`      | `draft`, `live`, `closed`, `archived`                                                                                                                                                                                                                                                                    | Life cycle of a launch: draft, live (taking traffic), closed (board closed), archived.                                                    |
| `config.offer_kind`         | `deposit`, `resit`                                                                                                                                                                                                                                                                                       | Back end offer type: a package deposit or a full price re-sit.                                                                            |
| `config.product_category`   | `vip_ticket`, `vip_upgrade`, `general_ticket`, `fe_other`, `be_product`                                                                                                                                                                                                                                  | What a Whop product is. vip_upgrade is the General to VIP upgrade, which legacy does not count as a VIP sale.                             |
| `config.source_match`       | `exact`, `prefix_dash`, `regex`                                                                                                                                                                                                                                                                          | How a source rule value is compared: exact, exact or as a prefix followed by a dash, or a regular expression.                             |
| `config.source_rule_kind`   | `internal_code`, `paid_code`, `paid_utm_source`, `own_channel`, `older_code_regex`                                                                                                                                                                                                                       | Kinds of attribution source rules taken from legacy PS_CONFIG.                                                                            |
| `config.test_filter_kind`   | `partner_prefix`, `email_domain`, `name_regex`                                                                                                                                                                                                                                                           | Kinds of test row filters. Test rows are excluded everywhere.                                                                             |
| `core.identity_kind`        | `email`, `phone`, `ghl_id`, `whop_user_id`                                                                                                                                                                                                                                                               | Kinds of identifiers a contact can have.                                                                                                  |
| `core.partner_group_type`   | `affiliate`, `internal`, `paid`                                                                                                                                                                                                                                                                          | Partner List group: affiliate partner, Peter's internal list, or Paid Media.                                                              |
| `core.refund_match_method`  | `whop_payment_id`, `legacy_heuristic`                                                                                                                                                                                                                                                                    | How a refund was tied to its sale: exactly by Whop payment ID, or by the legacy rules for imported rows.                                  |
| `core.sale_classification`  | `known`, `unknown`                                                                                                                                                                                                                                                                                       | known when the product and plan are set up in config, unknown otherwise (sent to the review queue).                                       |
| `core.sale_kind`            | `fe_sales`, `be_deposits`, `be_balance_payments`                                                                                                                                                                                                                                                         | Which sale table a payment lives in.                                                                                                      |
| `core.sale_status`          | `succeeded`, `refunded`, `partially_refunded`, `disputed`                                                                                                                                                                                                                                                | State of a Whop payment.                                                                                                                  |
| `derived.attribution_rule`  | `r01_partner_code`, `r02_same_email_code`, `r03_utm_source`, `r04_paid_plan`, `r05_paid_utm`, `r06_exact_email`, `r07_full_name`, `r08_email_one_off`, `r09_first_last_name`, `r10_receipt_id`, `r11_gmail_key`, `r12_local_part`, `r13_soft_app`, `r14_older_code`, `r15_own_channel`, `manual`, `none` | The attribution rule that decided a contact's owner. Rules 1 to 15 follow the legacy engine. manual is an Exec override.                  |
| `derived.commission_kind`   | `fe_pct`, `epl`, `be_pct`, `prize`, `flash`                                                                                                                                                                                                                                                              | Kinds of partner earnings.                                                                                                                |
| `derived.commission_status` | `pending`, `approved`, `paid`, `void`                                                                                                                                                                                                                                                                    | Payout state. Back end commission stays pending until accounting approves.                                                                |
| `derived.owner_group`       | `affiliate`, `internal`, `paid`, `none`                                                                                                                                                                                                                                                                  | Who gets credit for a contact: an affiliate partner, Peter's list, Paid Media, or no source.                                              |
| `app.app_role`              | `super_admin`, `exec`, `team`, `manager`, `partner`                                                                                                                                                                                                                                                      | Dashboard roles. super_admin is Exec plus user management. team is Peter's team and sees the Exec view. manager is the Affiliate Manager. |
| `ops.alert_severity`        | `info`, `warning`, `critical`                                                                                                                                                                                                                                                                            | How urgent an alert is.                                                                                                                   |
| `ops.job_status`            | `running`, `succeeded`, `failed`, `skipped`                                                                                                                                                                                                                                                              | State of a job run.                                                                                                                       |
| `ops.review_kind`           | `unknown_plan`, `unknown_product`, `unmatched_purchase_hint`, `payment_without_contact`, `unmapped_event`, `no_launch`                                                                                                                                                                                   | Kinds of items an admin needs to look at.                                                                                                 |

## Schema `ingest`

### `ingest.dead_letters`

Events that failed processing 6 times. Shown in Admin with one click replay.

| Column            | Type                       | Empty allowed | Meaning                                                                     |
| ----------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`              | `uuid`                     | no            | Unique row ID.                                                              |
| `raw_event_id`    | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `failed_at`       | `timestamp with time zone` | no            | When the event was given up on.                                             |
| `attempts`        | `integer`                  | no            | Attempts made before giving up.                                             |
| `error`           | `text`                     | no            | Last error message.                                                         |
| `stack`           | `text`                     | yes           | Last error stack, server side only.                                         |
| `resolved_at`     | `timestamp with time zone` | yes           | When an admin resolved it.                                                  |
| `resolved_by`     | `uuid`                     | yes           | Admin who resolved it.                                                      |
| `resolution_note` | `text`                     | yes           | What the admin did.                                                         |
| `created_at`      | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`      | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `ingest.event_map`

Maps an event name from a source to the clean table it belongs in. Editable in Admin. Filled from real payload samples in Phase 2.

| Column        | Type                       | Empty allowed | Meaning                                                   |
| ------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`          | `uuid`                     | no            | Unique row ID.                                            |
| `source`      | `ingest.source_name`       | no            | Source the rule applies to.                               |
| `match_type`  | `ingest.match_type`        | no            | How match_value is compared with the event name.          |
| `match_value` | `text`                     | no            | Event name, prefix or regular expression.                 |
| `target`      | `ingest.event_target`      | no            | Clean table the event goes to.                            |
| `priority`    | `integer`                  | no            | Lower numbers are checked first.                          |
| `is_active`   | `boolean`                  | no            | False to switch the rule off.                             |
| `notes`       | `text`                     | yes           | Why the rule exists.                                      |
| `created_at`  | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`  | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `ingest.rate_limits`

Webhook request counters per source, IP and second. Old rows are cleared as new ones arrive.

| Column         | Type                       | Empty allowed | Meaning                                                   |
| -------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `source`       | `ingest.source_name`       | no            | Source the request was for.                               |
| `ip`           | `inet`                     | no            | Caller IP address. 0.0.0.0 when unknown.                  |
| `window_start` | `timestamp with time zone` | no            | Start of the one second window.                           |
| `hits`         | `integer`                  | no            | Requests in the window.                                   |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `ingest.raw_events`

Every webhook body exactly as received. Only the status fields ever change. The same event delivered twice is stored once.

| Column            | Type                       | Empty allowed | Meaning                                                                                                           |
| ----------------- | -------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------- |
| `id`              | `uuid`                     | no            | Unique row ID.                                                                                                    |
| `source`          | `ingest.source_name`       | no            | Which source sent the event.                                                                                      |
| `source_event_id` | `text`                     | yes           | The sender's own event ID, when it has one.                                                                       |
| `idempotency_key` | `text`                     | no            | Key that makes a repeat delivery a duplicate. Rules per source are in docs/WEBHOOKS.md.                           |
| `event_type`      | `text`                     | yes           | Event name or type sent by the source.                                                                            |
| `launch_id`       | `uuid`                     | yes           | The launch this row belongs to.                                                                                   |
| `received_at`     | `timestamp with time zone` | no            | When the webhook arrived.                                                                                         |
| `occurred_at`     | `timestamp with time zone` | yes           | When the event happened, according to the sender.                                                                 |
| `headers`         | `jsonb`                    | no            | Request headers with secrets and personal data removed.                                                           |
| `payload`         | `jsonb`                    | no            | The body exactly as received.                                                                                     |
| `payload_sha256`  | `text`                     | no            | SHA-256 of the body, lower case hex.                                                                              |
| `signature_valid` | `boolean`                  | yes           | Result of the signature or secret check. Events that fail are refused and never stored, so this is true or empty. |
| `status`          | `ingest.event_status`      | no            | Processing state.                                                                                                 |
| `attempts`        | `integer`                  | no            | How many times processing was tried.                                                                              |
| `last_error`      | `text`                     | yes           | Last processing error, with the exact field path for validation errors.                                           |
| `processed_at`    | `timestamp with time zone` | yes           | When processing finished.                                                                                         |
| `request_ip`      | `inet`                     | yes           | IP address the webhook came from.                                                                                 |
| `created_at`      | `timestamp with time zone` | no            | When the row was created.                                                                                         |
| `updated_at`      | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                                         |
| `request_id`      | `text`                     | yes           | x-request-id of the webhook request that stored this event, for matching log lines.                               |
| `target`          | `ingest.event_target`      | yes           | Clean table the event was mapped into.                                                                            |
| `next_attempt_at` | `timestamp with time zone` | yes           | Earliest time of the next processing attempt after a failure.                                                     |
| `locked_until`    | `timestamp with time zone` | yes           | A processor run holds the event until this time. After it passes, another run may take it.                        |

### `ingest.sources`

Webhook sources. Secrets live in Supabase Vault or Edge Function secrets, never in this table.

| Column                  | Type                       | Empty allowed | Meaning                                                                                                                 |
| ----------------------- | -------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `id`                    | `uuid`                     | no            | Unique row ID.                                                                                                          |
| `name`                  | `ingest.source_name`       | no            | Source name.                                                                                                            |
| `is_active`             | `boolean`                  | no            | False to refuse events from this source.                                                                                |
| `secret_name`           | `text`                     | yes           | Vault secret name prefix. The receiver accepts <prefix> and <prefix>_next, so a secret can be rotated without downtime. |
| `last_received_at`      | `timestamp with time zone` | yes           | When the last event from this source arrived.                                                                           |
| `created_at`            | `timestamp with time zone` | no            | When the row was created.                                                                                               |
| `updated_at`            | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                                               |
| `is_processing_enabled` | `boolean`                  | no            | True when the processor maps this source's events. Off until its mappers exist.                                         |

## Schema `config`

### `config.app_settings`

Small app wide settings such as the logo URL and the GHL contact link base.

| Column        | Type                       | Empty allowed | Meaning                                                   |
| ------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `key`         | `text`                     | no            | Setting name.                                             |
| `value`       | `jsonb`                    | no            | Setting value as JSON.                                    |
| `description` | `text`                     | yes           | What the setting does.                                    |
| `created_at`  | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`  | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at`  | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.balance_offers`

Balance payment offers (payments after a deposit). Replaces PS_CONFIG balanceOffers. Recognised by GHL event name until Whop plan IDs exist.

| Column                 | Type                       | Empty allowed | Meaning                                                                    |
| ---------------------- | -------------------------- | ------------- | -------------------------------------------------------------------------- |
| `id`                   | `uuid`                     | no            | Unique row ID.                                                             |
| `launch_id`            | `uuid`                     | no            | The launch this row belongs to.                                            |
| `name`                 | `text`                     | no            | Offer name, for example Master.                                            |
| `ghl_event_text`       | `text`                     | no            | Text the GHL event name contains, for example "Backend Sale - Master".     |
| `never_credit_partner` | `boolean`                  | no            | True for re-sits. Never credited to a partner.                             |
| `hidden`               | `boolean`                  | no            | True when recognised but not shown or totalled (re-sits are paid in full). |
| `sort_order`           | `integer`                  | no            | Display order.                                                             |
| `created_at`           | `timestamp with time zone` | no            | When the row was created.                                                  |
| `updated_at`           | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                  |
| `deleted_at`           | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.                         |

### `config.faq_items`

Partner FAQ items. Filled from the legacy FAQ in Phase 6.

| Column       | Type                       | Empty allowed | Meaning                                                   |
| ------------ | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`         | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`  | `uuid`                     | no            | The launch this row belongs to.                           |
| `sort_order` | `integer`                  | no            | Display order.                                            |
| `question`   | `text`                     | no            | The question.                                             |
| `answer`     | `text`                     | no            | The answer.                                               |
| `created_at` | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at` | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at` | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.flash_rounds`

Flash bonus rounds. New unique opt-ins inside the round count toward its tiers.

| Column       | Type                       | Empty allowed | Meaning                                                   |
| ------------ | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`         | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`  | `uuid`                     | no            | The launch this row belongs to.                           |
| `code`       | `text`                     | no            | Round code, for example r1.                               |
| `label`      | `text`                     | no            | Display label of the round.                               |
| `starts_at`  | `timestamp with time zone` | no            | Round start, inclusive.                                   |
| `ends_at`    | `timestamp with time zone` | no            | Round end, exclusive.                                     |
| `created_at` | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at` | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at` | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.flash_tiers`

Tiers of a flash round: the first N entries (slots) to reach the target opt-ins win the amount. Prizes stack.

| Column         | Type                       | Empty allowed | Meaning                                                   |
| -------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`           | `uuid`                     | no            | Unique row ID.                                            |
| `round_id`     | `uuid`                     | no            | The flash round this tier belongs to.                     |
| `target`       | `integer`                  | no            | Opt-ins an entry needs inside the round.                  |
| `slots`        | `integer`                  | no            | How many entries can win this tier.                       |
| `amount_cents` | `bigint`                   | no            | Prize per winner, in cents.                               |
| `currency`     | `character(3)`             | no            | Currency code. USD by default.                            |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at`   | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.key_dates`

Key dates shown to partners on My Stats.

| Column       | Type                       | Empty allowed | Meaning                                                   |
| ------------ | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`         | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`  | `uuid`                     | no            | The launch this row belongs to.                           |
| `on_date`    | `date`                     | no            | The date.                                                 |
| `dow`        | `text`                     | no            | Day of week label, for example Mon.                       |
| `body`       | `text`                     | no            | What happens that day.                                    |
| `is_last`    | `boolean`                  | no            | True for the final date (highlighted).                    |
| `sort_order` | `integer`                  | no            | Display order.                                            |
| `created_at` | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at` | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at` | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.launch_sessions`

Feeder webinar sessions of a launch (Feeder, Encore 1, Encore 2). Replaces PS_CONFIG sessions.

| Column              | Type                       | Empty allowed | Meaning                                                                              |
| ------------------- | -------------------------- | ------------- | ------------------------------------------------------------------------------------ |
| `id`                | `uuid`                     | no            | Unique row ID.                                                                       |
| `launch_id`         | `uuid`                     | no            | The launch this row belongs to.                                                      |
| `short`             | `text`                     | no            | Short session name, for example Encore 1.                                            |
| `title`             | `text`                     | no            | Display title, for example "Encore 1 (Nov 12)".                                      |
| `event_label`       | `text`                     | no            | Registration event name shown for this session.                                      |
| `registered_before` | `timestamp with time zone` | yes           | A registration before this time belongs to this session. Empty for the last session. |
| `session_date`      | `date`                     | no            | Date of the webinar. Its attendees show as a bar on this date in the daily chart.    |
| `sort_order`        | `integer`                  | no            | Display and matching order.                                                          |
| `created_at`        | `timestamp with time zone` | no            | When the row was created.                                                            |
| `updated_at`        | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                            |
| `deleted_at`        | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.                                   |

### `config.launches`

One row per promo launch, for example "5DC November 2026". Replaces PS_CONFIG.launches.

| Column                  | Type                       | Empty allowed | Meaning                                                                                               |
| ----------------------- | -------------------------- | ------------- | ----------------------------------------------------------------------------------------------------- |
| `id`                    | `uuid`                     | no            | Unique row ID.                                                                                        |
| `slug`                  | `citext`                   | no            | Short unique name used in links, for example 5dc-nov-2026.                                            |
| `name`                  | `text`                     | no            | Display name of the launch.                                                                           |
| `ghl_launch_label`      | `text`                     | no            | The exact value GHL sends in the Promo launch field for this launch.                                  |
| `timezone`              | `text`                     | no            | Time zone the business windows are defined in. Europe/London for 5DC.                                 |
| `promo_starts_at`       | `timestamp with time zone` | no            | When the promo opens and points start.                                                                |
| `board_closes_at`       | `timestamp with time zone` | no            | When the leaderboard closes. Nothing after this earns points.                                         |
| `board_closes_text`     | `text`                     | yes           | How the closing time is written for people, for example "Monday 16 November 2026, 4pm UK (11:00 ET)". |
| `qualify_tickets`       | `integer`                  | no            | Qualifying VIP tickets an entry needs before it can win a leaderboard prize.                          |
| `points_per_optin`      | `integer`                  | no            | Base points for a new opt-in, before the multiplier.                                                  |
| `points_per_vip_ticket` | `integer`                  | no            | Base points per unrefunded VIP ticket, before the multiplier.                                         |
| `replay_opens_at`       | `timestamp with time zone` | yes           | When partners may start sending traffic to the replay page.                                           |
| `replay_warning`        | `text`                     | yes           | Warning shown with the replay link until replay_opens_at.                                             |
| `refund_window_ends_at` | `timestamp with time zone` | yes           | When the refund window closes. Final standings may be frozen after this.                              |
| `is_current`            | `boolean`                  | no            | True for the launch shown by default. Only one launch can be current.                                 |
| `status`                | `config.launch_status`     | no            | Life cycle status of the launch.                                                                      |
| `created_at`            | `timestamp with time zone` | no            | When the row was created.                                                                             |
| `updated_at`            | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                             |
| `deleted_at`            | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.                                                    |

### `config.multiplier_windows`

Point multiplier windows. Start inclusive, end exclusive. Windows of one launch never overlap. Outside every window the multiplier is 0.

| Column       | Type                       | Empty allowed | Meaning                                                          |
| ------------ | -------------------------- | ------------- | ---------------------------------------------------------------- |
| `id`         | `uuid`                     | no            | Unique row ID.                                                   |
| `launch_id`  | `uuid`                     | no            | The launch this row belongs to.                                  |
| `starts_at`  | `timestamp with time zone` | no            | Start of the window, inclusive.                                  |
| `ends_at`    | `timestamp with time zone` | no            | End of the window, exclusive.                                    |
| `multiplier` | `numeric(5,2)`             | no            | Points multiplier inside the window, for example 2.              |
| `label`      | `text`                     | no            | How the window is written for people, for example "9 to 12 Nov". |
| `created_at` | `timestamp with time zone` | no            | When the row was created.                                        |
| `updated_at` | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.        |
| `deleted_at` | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.               |

### `config.offers`

Back end deposit offers and re-sits. Replaces PS_CONFIG backendOffers and packagePrices.

| Column                 | Type                       | Empty allowed | Meaning                                                                                            |
| ---------------------- | -------------------------- | ------------- | -------------------------------------------------------------------------------------------------- |
| `id`                   | `uuid`                     | no            | Unique row ID.                                                                                     |
| `launch_id`            | `uuid`                     | no            | The launch this row belongs to.                                                                    |
| `name`                 | `text`                     | no            | Offer name as shown on the deposit cards, for example Initiate Deposit.                            |
| `kind`                 | `config.offer_kind`        | no            | Deposit or re-sit.                                                                                 |
| `package_price_cents`  | `bigint`                   | yes           | Full package price per unrefunded deposit, in cents. Used by the Total Backend Package Price card. |
| `never_credit_partner` | `boolean`                  | no            | True for previous students' re-sits. Never credited to a partner.                                  |
| `sort_order`           | `integer`                  | no            | Display order.                                                                                     |
| `created_at`           | `timestamp with time zone` | no            | When the row was created.                                                                          |
| `updated_at`           | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                          |
| `deleted_at`           | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.                                                 |

### `config.paid_ad_exclusions`

Ad campaigns left out of the Paid Ads tab, for example Triton_Test.

| Column          | Type                       | Empty allowed | Meaning                                                   |
| --------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`            | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`     | `uuid`                     | no            | The launch this row belongs to.                           |
| `campaign_name` | `text`                     | no            | Exact campaign name to leave out.                         |
| `created_at`    | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`    | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at`    | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.paid_baselines`

Paid stats of a previous promo, compared with the live promo on the Paid Ads tab. Replaces PS_CONFIG paidCompare.

| Column               | Type                       | Empty allowed | Meaning                                                   |
| -------------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`                 | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`          | `uuid`                     | no            | The launch this row belongs to.                           |
| `label`              | `text`                     | no            | Name of the earlier promo, for example June Event.        |
| `spend_cents`        | `bigint`                   | no            | Ad spend in cents.                                        |
| `fe_revenue_cents`   | `bigint`                   | no            | Front end revenue in cents.                               |
| `deposits_cents`     | `bigint`                   | no            | Back end deposits in cents.                               |
| `backend_cents`      | `bigint`                   | no            | Back end revenue in cents.                                |
| `lead_to_vip`        | `numeric(6,4)`             | no            | Lead to VIP rate as a fraction (0.17 is 17 percent).      |
| `vip_to_deposit`     | `numeric(6,4)`             | no            | VIP to deposit rate as a fraction.                        |
| `deposit_to_backend` | `numeric(6,4)`             | no            | Deposit to back end rate as a fraction.                   |
| `created_at`         | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`         | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at`         | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.plans`

Whop plans (checkout links). A back end plan points to a deposit offer or a balance offer. Unknown back end plans go to the review queue.

| Column               | Type                       | Empty allowed | Meaning                                                                                             |
| -------------------- | -------------------------- | ------------- | --------------------------------------------------------------------------------------------------- |
| `id`                 | `uuid`                     | no            | Unique row ID.                                                                                      |
| `whop_plan_id`       | `text`                     | no            | Whop plan ID, for example plan_dKB1eKV0WyQSm.                                                       |
| `product_id`         | `uuid`                     | no            | The product this plan sells.                                                                        |
| `name`               | `text`                     | yes           | Checkout name from the Whop Products tab.                                                           |
| `offer_id`           | `uuid`                     | yes           | Deposit or re-sit offer this plan pays for, if any.                                                 |
| `balance_offer_id`   | `uuid`                     | yes           | Balance offer this plan pays for, if any.                                                           |
| `price_cents`        | `bigint`                   | yes           | Plan price in cents, when known.                                                                    |
| `is_paid_media_plan` | `boolean`                  | no            | True for Paid funnel plans. A purchase on one credits the buyer to Paid Media (attribution rule 4). |
| `is_unknown`         | `boolean`                  | no            | True for a plan seen in a payment but not yet set up by an admin.                                   |
| `is_archived`        | `boolean`                  | no            | True for a plan no longer sold. Old payments on it still count.                                     |
| `created_at`         | `timestamp with time zone` | no            | When the row was created.                                                                           |
| `updated_at`         | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                           |
| `deleted_at`         | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.                                                  |

### `config.point_rule_texts`

Plain English point rules shown to partners. Text only, the engine does not read it.

| Column       | Type                       | Empty allowed | Meaning                                                   |
| ------------ | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`         | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`  | `uuid`                     | no            | The launch this row belongs to.                           |
| `sort_order` | `integer`                  | no            | Display order.                                            |
| `body`       | `text`                     | no            | One rule line.                                            |
| `created_at` | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at` | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at` | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.previous_promos`

Earlier promos used to split previous VIP buyers by date. Replaces PS_CONFIG prevPromos.

| Column       | Type                       | Empty allowed | Meaning                                                                                        |
| ------------ | -------------------------- | ------------- | ---------------------------------------------------------------------------------------------- |
| `id`         | `uuid`                     | no            | Unique row ID.                                                                                 |
| `label`      | `text`                     | no            | Promo name, for example Oct 2025.                                                              |
| `ends_month` | `date`                     | yes           | First day of the last month of the promo. Empty for the latest promo (takes everything after). |
| `sort_order` | `integer`                  | no            | Order, oldest first.                                                                           |
| `created_at` | `timestamp with time zone` | no            | When the row was created.                                                                      |
| `updated_at` | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                      |
| `deleted_at` | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.                                             |

### `config.prizes`

Leaderboard prizes by place. They go down the list to qualified entries only.

| Column         | Type                       | Empty allowed | Meaning                                                   |
| -------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`           | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`    | `uuid`                     | no            | The launch this row belongs to.                           |
| `place`        | `integer`                  | no            | Prize place, 1 is first.                                  |
| `amount_cents` | `bigint`                   | no            | Prize amount in cents.                                    |
| `currency`     | `character(3)`             | no            | Currency code. USD by default.                            |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at`   | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.products`

Whop products. Replaces PS_CONFIG vipProductIds, frontEndProductIds and backEndProductIds.

| Column            | Type                       | Empty allowed | Meaning                                                                                                |
| ----------------- | -------------------------- | ------------- | ------------------------------------------------------------------------------------------------------ |
| `id`              | `uuid`                     | no            | Unique row ID.                                                                                         |
| `whop_product_id` | `text`                     | no            | Whop product ID, for example prod_m6GsbVIqmVq6c.                                                       |
| `name`            | `text`                     | no            | Product name.                                                                                          |
| `category`        | `config.product_category`  | no            | What the product is.                                                                                   |
| `is_vip`          | `boolean`                  | no            | True when a paid purchase is a VIP sale (legacy vipProductIds). Earns points and front end commission. |
| `is_front_end`    | `boolean`                  | no            | True for front end products (legacy frontEndProductIds).                                               |
| `is_back_end`     | `boolean`                  | no            | True for back end products (legacy backEndProductIds).                                                 |
| `created_at`      | `timestamp with time zone` | no            | When the row was created.                                                                              |
| `updated_at`      | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                              |
| `deleted_at`      | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.                                                     |

### `config.source_rules`

Attribution source rules: internal and paid codes, paid utm sources, Peter's own channels and the older promo code pattern.

| Column       | Type                       | Empty allowed | Meaning                                                   |
| ------------ | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`         | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`  | `uuid`                     | no            | The launch this row belongs to.                           |
| `kind`       | `config.source_rule_kind`  | no            | Which rule list this value belongs to.                    |
| `value`      | `text`                     | no            | The code, utm value or regular expression.                |
| `match`      | `config.source_match`      | no            | How the value is compared.                                |
| `sort_order` | `integer`                  | no            | Order within the list.                                    |
| `created_at` | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at` | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at` | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.test_filters`

Test row filters, used for every launch. Rows matching any filter are excluded everywhere.

| Column       | Type                       | Empty allowed | Meaning                                                   |
| ------------ | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`         | `uuid`                     | no            | Unique row ID.                                            |
| `kind`       | `config.test_filter_kind`  | no            | What the filter checks.                                   |
| `value`      | `text`                     | no            | Prefix, email domain or regular expression.               |
| `created_at` | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at` | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
| `deleted_at` | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.        |

### `config.ticket_rules`

How many tickets a VIP payment is worth when it is not 1. Matches by plan, or by amount on a product (empty product means any VIP product). Replaces PS_CONFIG bundle.

| Column         | Type                       | Empty allowed | Meaning                                                       |
| -------------- | -------------------------- | ------------- | ------------------------------------------------------------- |
| `id`           | `uuid`                     | no            | Unique row ID.                                                |
| `launch_id`    | `uuid`                     | no            | The launch this row belongs to.                               |
| `product_id`   | `uuid`                     | yes           | Product the rule applies to. Empty means any VIP product.     |
| `plan_id`      | `uuid`                     | yes           | Plan the rule applies to, when matching by plan.              |
| `amount_cents` | `bigint`                   | yes           | Payment amount the rule applies to, when matching by amount.  |
| `tickets`      | `integer`                  | no            | Tickets the payment counts as. Revenue stays the amount paid. |
| `note`         | `text`                     | yes           | Why the rule exists.                                          |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                     |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.     |
| `deleted_at`   | `timestamp with time zone` | yes           | When the row was soft deleted. Empty while active.            |

## Schema `core`

### `core.all_purchases` (view)

Read only view of all three sale tables, with a kind column.

| Column             | Type                       | Empty allowed | Meaning                                                                  |
| ------------------ | -------------------------- | ------------- | ------------------------------------------------------------------------ |
| `kind`             | `core.sale_kind`           | yes           | Which sale table the row comes from.                                     |
| `id`               | `uuid`                     | yes           | Unique row ID.                                                           |
| `launch_id`        | `uuid`                     | yes           | The launch this row belongs to.                                          |
| `contact_id`       | `uuid`                     | yes           | The contact this row belongs to.                                         |
| `whop_payment_id`  | `text`                     | yes           | Whop payment ID (the receipt ID). A repeat delivery is the same payment. |
| `product_id`       | `uuid`                     | yes           | The configured product, when known.                                      |
| `plan_id`          | `uuid`                     | yes           | The configured plan, when known.                                         |
| `offer_id`         | `uuid`                     | yes           | Deposit offer, for deposits only.                                        |
| `balance_offer_id` | `uuid`                     | yes           | Balance offer, for balance payments only.                                |
| `amount_cents`     | `bigint`                   | yes           | Amount paid in cents.                                                    |
| `currency`         | `character(3)`             | yes           | Currency code. USD by default.                                           |
| `occurred_at`      | `timestamp with time zone` | yes           | When the payment succeeded.                                              |
| `status`           | `core.sale_status`         | yes           | Payment state.                                                           |
| `classification`   | `core.sale_classification` | yes           | known or unknown product and plan.                                       |

### `core.be_balance_payments`

Balance payments after a deposit. Recognised by GHL event name until balance plan IDs exist.

| Column             | Type                       | Empty allowed | Meaning                                                                                                                     |
| ------------------ | -------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `id`               | `uuid`                     | no            | Unique row ID.                                                                                                              |
| `launch_id`        | `uuid`                     | no            | The launch this row belongs to.                                                                                             |
| `contact_id`       | `uuid`                     | yes           | The GHL contact who paid. Set from the purchase hint, else by Whop user ID, email key, then phone key. Empty until matched. |
| `whop_payment_id`  | `text`                     | no            | Whop payment ID (the receipt ID). A repeat delivery is the same payment.                                                    |
| `whop_user_id`     | `text`                     | yes           | Whop user ID of the buyer.                                                                                                  |
| `whop_product_id`  | `text`                     | yes           | Whop product ID as sent, kept even when the product is unknown.                                                             |
| `whop_plan_id`     | `text`                     | yes           | Whop plan ID as sent, kept even when the plan is unknown.                                                                   |
| `product_id`       | `uuid`                     | yes           | The configured product, when known.                                                                                         |
| `plan_id`          | `uuid`                     | yes           | The configured plan, when known.                                                                                            |
| `balance_offer_id` | `uuid`                     | yes           | Balance offer the payment is for.                                                                                           |
| `installment_no`   | `integer`                  | yes           | Installment number, when known.                                                                                             |
| `amount_cents`     | `bigint`                   | no            | Amount paid in cents.                                                                                                       |
| `currency`         | `character(3)`             | no            | Currency code.                                                                                                              |
| `occurred_at`      | `timestamp with time zone` | no            | When the payment succeeded.                                                                                                 |
| `status`           | `core.sale_status`         | no            | Payment state.                                                                                                              |
| `classification`   | `core.sale_classification` | no            | known or unknown product and plan.                                                                                          |
| `buyer_email`      | `citext`                   | yes           | Buyer email from Whop. Exec only.                                                                                           |
| `buyer_email_key`  | `text`                     | yes           | Matching key for the buyer email.                                                                                           |
| `buyer_name`       | `text`                     | yes           | Buyer name from Whop. Partners see it as "First L." only.                                                                   |
| `buyer_phone`      | `text`                     | yes           | Buyer phone from Whop, when sent. Exec only.                                                                                |
| `ghl_hint_id`      | `uuid`                     | yes           | The matching GHL purchase hint.                                                                                             |
| `raw_event_id`     | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event.                                                 |
| `created_at`       | `timestamp with time zone` | no            | When the row was created.                                                                                                   |
| `updated_at`       | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                                                   |

### `core.be_deposits`

Back end deposits and re-sits: Initiate, Master and Council deposits, QAFC and EMF re-sits.

| Column            | Type                       | Empty allowed | Meaning                                                                                                                          |
| ----------------- | -------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `id`              | `uuid`                     | no            | Unique row ID.                                                                                                                   |
| `launch_id`       | `uuid`                     | no            | The launch this row belongs to.                                                                                                  |
| `contact_id`      | `uuid`                     | yes           | The GHL contact who paid. Set from the purchase hint, else by Whop user ID, email key, then phone key. Empty until matched.      |
| `whop_payment_id` | `text`                     | no            | Whop payment ID (the receipt ID). A repeat delivery is the same payment.                                                         |
| `whop_user_id`    | `text`                     | yes           | Whop user ID of the buyer.                                                                                                       |
| `whop_product_id` | `text`                     | yes           | Whop product ID as sent, kept even when the product is unknown.                                                                  |
| `whop_plan_id`    | `text`                     | yes           | Whop plan ID as sent, kept even when the plan is unknown.                                                                        |
| `product_id`      | `uuid`                     | yes           | The configured product, when known.                                                                                              |
| `plan_id`         | `uuid`                     | yes           | The configured plan, when known.                                                                                                 |
| `offer_id`        | `uuid`                     | yes           | Deposit or re-sit offer, by plan ID, then by product ID when only one offer uses it. Empty means "Re-sit (plan not recognised)". |
| `amount_cents`    | `bigint`                   | no            | Amount paid in cents.                                                                                                            |
| `currency`        | `character(3)`             | no            | Currency code.                                                                                                                   |
| `occurred_at`     | `timestamp with time zone` | no            | When the payment succeeded.                                                                                                      |
| `status`          | `core.sale_status`         | no            | Payment state.                                                                                                                   |
| `classification`  | `core.sale_classification` | no            | known or unknown product and plan.                                                                                               |
| `buyer_email`     | `citext`                   | yes           | Buyer email from Whop. Exec only.                                                                                                |
| `buyer_email_key` | `text`                     | yes           | Matching key for the buyer email.                                                                                                |
| `buyer_name`      | `text`                     | yes           | Buyer name from Whop. Partners see it as "First L." only.                                                                        |
| `buyer_phone`     | `text`                     | yes           | Buyer phone from Whop, when sent. Exec only.                                                                                     |
| `ghl_hint_id`     | `uuid`                     | yes           | The matching GHL purchase hint.                                                                                                  |
| `raw_event_id`    | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event.                                                      |
| `created_at`      | `timestamp with time zone` | no            | When the row was created.                                                                                                        |
| `updated_at`      | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                                                        |

### `core.breakout_attendance`

Breakout Session attendees. Counted by unique name, never matched to contacts. Exec only.

| Column         | Type                       | Empty allowed | Meaning                                                                     |
| -------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`           | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`    | `uuid`                     | no            | The launch this row belongs to.                                             |
| `name`         | `text`                     | no            | Name as sent.                                                               |
| `name_key`     | `text`                     | yes           | Matching key for the name.                                                  |
| `email`        | `citext`                   | yes           | Email as sent. Exec only.                                                   |
| `attended_at`  | `timestamp with time zone` | no            | Attendance time.                                                            |
| `raw_event_id` | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.challenge_attendance`

5-Day Challenge attendance, one row per contact per day.

| Column           | Type                       | Empty allowed | Meaning                                                                     |
| ---------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`             | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`      | `uuid`                     | no            | The launch this row belongs to.                                             |
| `day_label`      | `text`                     | no            | Day name as sent, for example "5-Day Challenge Attended - Day 1".           |
| `day_number`     | `integer`                  | no            | Day number. 999 when the label has no number, for example Bonus Day.        |
| `contact_id`     | `uuid`                     | yes           | The contact this row belongs to.                                            |
| `ghl_contact_id` | `text`                     | yes           | GHL contact ID as sent.                                                     |
| `email`          | `citext`                   | yes           | Email as sent. Exec only.                                                   |
| `email_key`      | `text`                     | yes           | Matching key for the email.                                                 |
| `attended_at`    | `timestamp with time zone` | no            | Attendance time.                                                            |
| `raw_event_id`   | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`     | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`     | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.contact_identities`

Every email, phone and ID a contact ever used. Two GHL contacts may share an email, so a value can belong to more than one contact.

| Column          | Type                       | Empty allowed | Meaning                                                           |
| --------------- | -------------------------- | ------------- | ----------------------------------------------------------------- |
| `id`            | `uuid`                     | no            | Unique row ID.                                                    |
| `contact_id`    | `uuid`                     | no            | The contact this row belongs to.                                  |
| `kind`          | `core.identity_kind`       | no            | Kind of identifier.                                               |
| `value`         | `text`                     | no            | The identifier, stored as its matching key for emails and phones. |
| `first_seen_at` | `timestamp with time zone` | no            | When this identifier was first seen on the contact.               |
| `created_at`    | `timestamp with time zone` | no            | When the row was created.                                         |
| `updated_at`    | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.         |

### `core.contacts`

People. Keyed by GHL contact ID, else by email (legacy rule). Name, email and phone hold the latest non empty values. Personal data: Exec only.

| Column           | Type                       | Empty allowed | Meaning                                                                     |
| ---------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`             | `uuid`                     | no            | Unique row ID.                                                              |
| `ghl_contact_id` | `text`                     | yes           | GHL contact ID (the legacy Lead ID).                                        |
| `whop_user_id`   | `text`                     | yes           | Whop user ID, once a payment links it.                                      |
| `email`          | `citext`                   | yes           | Latest non empty email.                                                     |
| `email_key`      | `text`                     | yes           | Matching key for the email (legacy gmailKey).                               |
| `name`           | `text`                     | yes           | Latest non empty full name.                                                 |
| `name_key`       | `text`                     | yes           | Matching key for the name (legacy nameKey).                                 |
| `phone`          | `text`                     | yes           | Latest non empty phone as received.                                         |
| `phone_key`      | `text`                     | yes           | Matching key for the phone (legacy normPhone). Empty under 7 digits.        |
| `ghl_created_at` | `timestamp with time zone` | yes           | When GHL created the contact.                                               |
| `first_seen_at`  | `timestamp with time zone` | no            | First event time for this contact.                                          |
| `last_seen_at`   | `timestamp with time zone` | no            | Latest event time for this contact.                                         |
| `is_test`        | `boolean`                  | no            | True for test contacts. Excluded everywhere.                                |
| `raw_event_id`   | `uuid`                     | yes           | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`     | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`     | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.disputes`

Chargebacks from Whop. Shown as a flag on the payment.

| Column            | Type                       | Empty allowed | Meaning                                                                     |
| ----------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`              | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`       | `uuid`                     | no            | The launch this row belongs to.                                             |
| `whop_dispute_id` | `text`                     | no            | Whop dispute ID.                                                            |
| `whop_payment_id` | `text`                     | no            | Disputed payment.                                                           |
| `status`          | `text`                     | no            | Dispute status as sent by Whop.                                             |
| `amount_cents`    | `bigint`                   | yes           | Disputed amount in cents.                                                   |
| `opened_at`       | `timestamp with time zone` | yes           | When the dispute opened.                                                    |
| `closed_at`       | `timestamp with time zone` | yes           | When the dispute closed.                                                    |
| `raw_event_id`    | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`      | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`      | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.fe_sales`

Every front end Whop payment: VIP ticket, bundle, Bring a Friend, VIP upgrade and General Ticket.

| Column            | Type                       | Empty allowed | Meaning                                                                                                                     |
| ----------------- | -------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `id`              | `uuid`                     | no            | Unique row ID.                                                                                                              |
| `launch_id`       | `uuid`                     | no            | The launch this row belongs to.                                                                                             |
| `contact_id`      | `uuid`                     | yes           | The GHL contact who paid. Set from the purchase hint, else by Whop user ID, email key, then phone key. Empty until matched. |
| `whop_payment_id` | `text`                     | no            | Whop payment ID (the receipt ID). A repeat delivery is the same payment.                                                    |
| `whop_user_id`    | `text`                     | yes           | Whop user ID of the buyer.                                                                                                  |
| `whop_product_id` | `text`                     | yes           | Whop product ID as sent, kept even when the product is unknown.                                                             |
| `whop_plan_id`    | `text`                     | yes           | Whop plan ID as sent, kept even when the plan is unknown.                                                                   |
| `product_id`      | `uuid`                     | yes           | The configured product, when known.                                                                                         |
| `plan_id`         | `uuid`                     | yes           | The configured plan, when known.                                                                                            |
| `amount_cents`    | `bigint`                   | no            | Amount paid in cents.                                                                                                       |
| `currency`        | `character(3)`             | no            | Currency code.                                                                                                              |
| `occurred_at`     | `timestamp with time zone` | no            | When the payment succeeded.                                                                                                 |
| `status`          | `core.sale_status`         | no            | Payment state.                                                                                                              |
| `classification`  | `core.sale_classification` | no            | known or unknown product and plan.                                                                                          |
| `buyer_email`     | `citext`                   | yes           | Buyer email from Whop. Exec only.                                                                                           |
| `buyer_email_key` | `text`                     | yes           | Matching key for the buyer email.                                                                                           |
| `buyer_name`      | `text`                     | yes           | Buyer name from Whop. Partners see it as "First L." only.                                                                   |
| `buyer_phone`     | `text`                     | yes           | Buyer phone from Whop, when sent. Exec only.                                                                                |
| `ghl_hint_id`     | `uuid`                     | yes           | The matching GHL purchase hint.                                                                                             |
| `raw_event_id`    | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event.                                                 |
| `created_at`      | `timestamp with time zone` | no            | When the row was created.                                                                                                   |
| `updated_at`      | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                                                   |

### `core.generic_events`

Events with no specific table. They show up on an "Other events" card automatically (legacy behaviour).

| Column         | Type                       | Empty allowed | Meaning                                                                     |
| -------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`           | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`    | `uuid`                     | yes           | The launch this row belongs to.                                             |
| `contact_id`   | `uuid`                     | yes           | The contact this row belongs to.                                            |
| `source`       | `ingest.source_name`       | no            | Source of the event.                                                        |
| `event_name`   | `text`                     | no            | Event name as sent.                                                         |
| `occurred_at`  | `timestamp with time zone` | no            | When the event happened.                                                    |
| `data`         | `jsonb`                    | no            | Event fields as sent, personal data removed.                                |
| `raw_event_id` | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.launch_partners`

A partner's terms, links and group for one launch. Rows from the Partner List.

| Column            | Type                       | Empty allowed | Meaning                                                                     |
| ----------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`              | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`       | `uuid`                     | no            | The launch this row belongs to.                                             |
| `partner_id`      | `uuid`                     | no            | The partner.                                                                |
| `group_type`      | `core.partner_group_type`  | no            | Affiliate, internal or paid.                                                |
| `sort_order`      | `integer`                  | no            | Row number in the legacy Partner List sheet. Affiliates start at row 4.     |
| `commission_type` | `text`                     | yes           | Commission type text as written in the Partner List.                        |
| `fe_pct`          | `numeric(6,3)`             | yes           | Front end commission percent, read with the legacy pct rule.                |
| `be_pct`          | `numeric(6,3)`             | yes           | Back end commission percent, read with the legacy pct rule.                 |
| `fe_raw`          | `text`                     | yes           | Front end terms as written.                                                 |
| `be_raw`          | `text`                     | yes           | Back end terms as written.                                                  |
| `epl_rate_cents`  | `bigint`                   | yes           | Earnings per lead rate in cents, read with the legacy eplRate rule.         |
| `promo_link`      | `text`                     | yes           | Partner promo link.                                                         |
| `replay_link`     | `text`                     | yes           | Partner replay link.                                                        |
| `jv_kit_link`     | `text`                     | yes           | JV kit link.                                                                |
| `on_leaderboard`  | `boolean`                  | no            | True when the partner is on the leaderboard (legacy column L = yes).        |
| `raw_event_id`    | `uuid`                     | yes           | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`      | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`      | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.optins`

Feeder webinar registrations (Feeder, Encore 1, Encore 2).

| Column          | Type                       | Empty allowed | Meaning                                                                     |
| --------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`            | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`     | `uuid`                     | no            | The launch this row belongs to.                                             |
| `contact_id`    | `uuid`                     | no            | The contact this row belongs to.                                            |
| `touchpoint_id` | `uuid`                     | yes           | The touchpoint this registration came from.                                 |
| `session_short` | `text`                     | no            | Session by registration time, using config.launch_sessions.                 |
| `occurred_at`   | `timestamp with time zone` | no            | Registration time.                                                          |
| `raw_event_id`  | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`    | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`    | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.partner_group_members`

Members of a partner group.

| Column         | Type                       | Empty allowed | Meaning                                                   |
| -------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`           | `uuid`                     | no            | Unique row ID.                                            |
| `group_id`     | `uuid`                     | no            | The group.                                                |
| `partner_id`   | `uuid`                     | no            | The member partner.                                       |
| `display_name` | `text`                     | no            | Member name shown in the group, for example Spellsology.  |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `core.partner_groups`

Partner groups. Each group is one leaderboard entry with combined numbers. Members still see their own stats.

| Column       | Type                       | Empty allowed | Meaning                                                   |
| ------------ | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`         | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`  | `uuid`                     | no            | The launch this row belongs to.                           |
| `name`       | `text`                     | no            | Group name, for example SBI Group.                        |
| `created_at` | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at` | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `core.partners`

Partners across launches, keyed by partner code (case insensitive).

| Column         | Type                       | Empty allowed | Meaning                                                                  |
| -------------- | -------------------------- | ------------- | ------------------------------------------------------------------------ |
| `id`           | `uuid`                     | no            | Unique row ID.                                                           |
| `code`         | `citext`                   | no            | Partner code, for example spells_5dc_w. The am_id GHL sends.             |
| `first_name`   | `text`                     | yes           | Contact first name from the Partner List.                                |
| `last_name`    | `text`                     | yes           | Contact last name from the Partner List.                                 |
| `display_name` | `text`                     | yes           | Business or display name.                                                |
| `email`        | `citext`                   | yes           | Partner contact email. Exec only.                                        |
| `is_test`      | `boolean`                  | no            | True for test partners (code starts with far-test). Excluded everywhere. |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                                |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                |

### `core.payment_failures`

Failed Whop payments, for follow up. Not counted anywhere.

| Column            | Type                       | Empty allowed | Meaning                                                                     |
| ----------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`              | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`       | `uuid`                     | no            | The launch this row belongs to.                                             |
| `whop_payment_id` | `text`                     | no            | Failed payment ID.                                                          |
| `contact_id`      | `uuid`                     | yes           | The contact this row belongs to.                                            |
| `amount_cents`    | `bigint`                   | yes           | Attempted amount in cents.                                                  |
| `failure_message` | `text`                     | yes           | Failure reason from Whop.                                                   |
| `decline_code`    | `text`                     | yes           | Card decline code, when sent.                                               |
| `occurred_at`     | `timestamp with time zone` | no            | When the payment failed.                                                    |
| `raw_event_id`    | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`      | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`      | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.purchase_hints`

GHL purchase events. They tie a Whop payment to a GHL contact and its partner data. Unmatched after 2 hours raises an alert.

| Column                  | Type                       | Empty allowed | Meaning                                                                     |
| ----------------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`                    | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`             | `uuid`                     | no            | The launch this row belongs to.                                             |
| `receipt_id`            | `text`                     | yes           | Whop receipt ID (the Whop payment ID).                                      |
| `contact_id`            | `uuid`                     | no            | The contact this row belongs to.                                            |
| `touchpoint_id`         | `uuid`                     | yes           | The touchpoint row for the same GHL event.                                  |
| `ghl_event_name`        | `text`                     | no            | GHL event name, for example "5-Day Challenge - Backend Sale - Master".      |
| `amount_cents`          | `bigint`                   | yes           | Amount GHL reported, in cents. Whop's amount wins.                          |
| `product_name`          | `text`                     | yes           | Product name GHL reported.                                                  |
| `whop_plan_id`          | `text`                     | yes           | Plan ID GHL reported, trimmed.                                              |
| `whop_product_id`       | `text`                     | yes           | Product ID GHL reported, trimmed.                                           |
| `partner_code_raw`      | `text`                     | yes           | Partner code as sent.                                                       |
| `utm_source`            | `text`                     | yes           | utm_source as sent.                                                         |
| `utm_medium`            | `text`                     | yes           | utm_medium as sent.                                                         |
| `utm_campaign`          | `text`                     | yes           | utm_campaign as sent.                                                       |
| `utm_content`           | `text`                     | yes           | utm_content as sent.                                                        |
| `subid1`                | `text`                     | yes           | Sub ID 1.                                                                   |
| `subid2`                | `text`                     | yes           | Sub ID 2.                                                                   |
| `subid3`                | `text`                     | yes           | Sub ID 3.                                                                   |
| `page`                  | `text`                     | yes           | Page name, when sent.                                                       |
| `funnel`                | `text`                     | yes           | Funnel name, when sent.                                                     |
| `occurred_at`           | `timestamp with time zone` | no            | When GHL logged the purchase.                                               |
| `matched_payment_table` | `core.sale_kind`           | yes           | Sale table of the matched Whop payment.                                     |
| `matched_payment_id`    | `uuid`                     | yes           | ID of the matched Whop payment row.                                         |
| `matched_at`            | `timestamp with time zone` | yes           | When the match was made.                                                    |
| `raw_event_id`          | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`            | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`            | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.refunds`

Refunds. A Whop refund names the payment it refunds, so matching is exact. Imported legacy refunds use the legacy rules.

| Column            | Type                       | Empty allowed | Meaning                                                                                            |
| ----------------- | -------------------------- | ------------- | -------------------------------------------------------------------------------------------------- |
| `id`              | `uuid`                     | no            | Unique row ID.                                                                                     |
| `launch_id`       | `uuid`                     | no            | The launch this row belongs to.                                                                    |
| `contact_id`      | `uuid`                     | yes           | The contact this row belongs to.                                                                   |
| `whop_refund_id`  | `text`                     | yes           | Whop refund ID. Empty for imported legacy refunds.                                                 |
| `whop_payment_id` | `text`                     | yes           | Whop payment the refund is for.                                                                    |
| `amount_cents`    | `bigint`                   | no            | Refunded amount in cents.                                                                          |
| `currency`        | `character(3)`             | no            | Currency code.                                                                                     |
| `occurred_at`     | `timestamp with time zone` | no            | When the refund happened.                                                                          |
| `status`          | `text`                     | yes           | Refund status as sent by Whop.                                                                     |
| `matched_table`   | `core.sale_kind`           | yes           | Sale table of the refunded payment.                                                                |
| `matched_sale_id` | `uuid`                     | yes           | ID of the refunded payment row. Set by the engine for legacy refunds.                              |
| `match_method`    | `core.refund_match_method` | yes           | How the refund was matched.                                                                        |
| `is_vip_refund`   | `boolean`                  | yes           | Legacy imports only: true when the refund row was a VIP refund. VIP refunds only cancel VIP sales. |
| `raw_event_id`    | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event.                        |
| `created_at`      | `timestamp with time zone` | no            | When the row was created.                                                                          |
| `updated_at`      | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                          |

### `core.soft_apps`

Soft application form submissions. Attribution rule 13 reads these.

| Column         | Type                       | Empty allowed | Meaning                                                                     |
| -------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`           | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`    | `uuid`                     | no            | The launch this row belongs to.                                             |
| `contact_id`   | `uuid`                     | yes           | The contact this row belongs to.                                            |
| `submitted_at` | `timestamp with time zone` | no            | When the form was submitted.                                                |
| `answers`      | `jsonb`                    | no            | Form answers as sent.                                                       |
| `raw_event_id` | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.touchpoints`

One row per GHL event of any kind. Attribution reads these (the legacy log rows).

| Column              | Type                       | Empty allowed | Meaning                                                                     |
| ------------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`                | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`         | `uuid`                     | no            | The launch this row belongs to.                                             |
| `contact_id`        | `uuid`                     | no            | The contact this row belongs to.                                            |
| `raw_event_id`      | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `occurred_at`       | `timestamp with time zone` | no            | When the event happened.                                                    |
| `event_name`        | `text`                     | no            | GHL event name, for example Feeder Webinar Registered.                      |
| `partner_code_raw`  | `text`                     | yes           | Partner code as sent ({{contact.am_id}}).                                   |
| `utm_source`        | `text`                     | yes           | utm_source as sent.                                                         |
| `utm_medium`        | `text`                     | yes           | utm_medium as sent (last attribution source).                               |
| `utm_campaign`      | `text`                     | yes           | utm_campaign as sent (last attribution source).                             |
| `utm_content`       | `text`                     | yes           | utm_content as sent.                                                        |
| `first_attr_source` | `text`                     | yes           | GHL first attribution source.                                               |
| `last_attr_source`  | `text`                     | yes           | GHL last attribution source.                                                |
| `subid1`            | `text`                     | yes           | Partner sub ID 1.                                                           |
| `subid2`            | `text`                     | yes           | Partner sub ID 2.                                                           |
| `subid3`            | `text`                     | yes           | Partner sub ID 3.                                                           |
| `page`              | `text`                     | yes           | Page name, when GHL sends it.                                               |
| `funnel`            | `text`                     | yes           | Funnel name, when GHL sends it.                                             |
| `receipt_id`        | `text`                     | yes           | Whop receipt ID on purchase events.                                         |
| `created_at`        | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`        | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

### `core.webinar_attendance`

Feeder webinar attendees. Matched to contacts by GHL ID, then email. Unmatched attendees keep contact_id empty and count only under All sources.

| Column           | Type                       | Empty allowed | Meaning                                                                     |
| ---------------- | -------------------------- | ------------- | --------------------------------------------------------------------------- |
| `id`             | `uuid`                     | no            | Unique row ID.                                                              |
| `launch_id`      | `uuid`                     | no            | The launch this row belongs to.                                             |
| `session_short`  | `text`                     | no            | Which session they attended.                                                |
| `contact_id`     | `uuid`                     | yes           | The contact this row belongs to.                                            |
| `ghl_contact_id` | `text`                     | yes           | GHL contact ID as sent.                                                     |
| `email`          | `citext`                   | yes           | Email as sent. Exec only.                                                   |
| `email_key`      | `text`                     | yes           | Matching key for the email.                                                 |
| `attended_at`    | `timestamp with time zone` | no            | Attendance time. Date filters use this.                                     |
| `raw_event_id`   | `uuid`                     | no            | The raw webhook this row came from, for tracing back to the original event. |
| `created_at`     | `timestamp with time zone` | no            | When the row was created.                                                   |
| `updated_at`     | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                   |

## Schema `derived`

### `derived.attribution_overrides`

Exec manual owner changes. An active override beats every rule. Every change goes to the audit log.

| Column        | Type                       | Empty allowed | Meaning                                                   |
| ------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`          | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`   | `uuid`                     | no            | The launch this row belongs to.                           |
| `contact_id`  | `uuid`                     | no            | The contact this row belongs to.                          |
| `owner_group` | `derived.owner_group`      | no            | Owner group to force.                                     |
| `partner_id`  | `uuid`                     | yes           | Partner to credit, when the owner is a partner.           |
| `reason`      | `text`                     | no            | Why the override was made. Required.                      |
| `created_by`  | `uuid`                     | yes           | Exec who made it.                                         |
| `revoked_at`  | `timestamp with time zone` | yes           | When it was withdrawn. Empty while active.                |
| `revoked_by`  | `uuid`                     | yes           | Exec who withdrew it.                                     |
| `created_at`  | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`  | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `derived.commissions`

Partner earnings. Back end commission stays pending until accounting approves (legacy rule).

| Column            | Type                        | Empty allowed | Meaning                                                   |
| ----------------- | --------------------------- | ------------- | --------------------------------------------------------- |
| `id`              | `uuid`                      | no            | Unique row ID.                                            |
| `launch_id`       | `uuid`                      | no            | The launch this row belongs to.                           |
| `partner_id`      | `uuid`                      | no            | Partner who earned it.                                    |
| `sale_table`      | `core.sale_kind`            | yes           | Sale table, for sale based commission.                    |
| `sale_id`         | `uuid`                      | yes           | Sale row, for sale based commission.                      |
| `kind`            | `derived.commission_kind`   | no            | Kind of earning.                                          |
| `amount_cents`    | `bigint`                    | no            | Amount in cents. Negative for a reversal.                 |
| `currency`        | `character(3)`              | no            | Currency code.                                            |
| `status`          | `derived.commission_status` | no            | Payout state.                                             |
| `approved_by`     | `uuid`                      | yes           | Who approved it.                                          |
| `approved_at`     | `timestamp with time zone`  | yes           | When it was approved.                                     |
| `paid_at`         | `timestamp with time zone`  | yes           | When it was paid.                                         |
| `payout_batch_id` | `uuid`                      | yes           | Payout batch it was paid in.                              |
| `created_at`      | `timestamp with time zone`  | no            | When the row was created.                                 |
| `updated_at`      | `timestamp with time zone`  | no            | When the row was last changed. Kept current by a trigger. |

### `derived.contact_attribution`

Who owns each contact for a launch, and which rule decided it.

| Column               | Type                       | Empty allowed | Meaning                                                                                           |
| -------------------- | -------------------------- | ------------- | ------------------------------------------------------------------------------------------------- |
| `launch_id`          | `uuid`                     | no            | The launch this row belongs to.                                                                   |
| `contact_id`         | `uuid`                     | no            | The contact this row belongs to.                                                                  |
| `owner_group`        | `derived.owner_group`      | no            | Owner group.                                                                                      |
| `partner_id`         | `uuid`                     | yes           | Owning partner, when the owner is a partner in the Partner List.                                  |
| `owner_code`         | `text`                     | yes           | Code credited, as legacy shows it.                                                                |
| `legacy_code`        | `text`                     | yes           | Code kept for display when credited to Peter's list, for example a previous 5DC partner code.     |
| `rule`               | `derived.attribution_rule` | no            | Rule that decided the owner.                                                                      |
| `matched_contact_id` | `uuid`                     | yes           | For matching rules 2 and 6 to 13: the contact whose source was copied.                            |
| `channel`            | `text`                     | yes           | Peter's own channel name for rule 15.                                                             |
| `live_no_reg`        | `boolean`                  | no            | True for a No Source contact who bought a VIP ticket on a live webinar page with no registration. |
| `computed_at`        | `timestamp with time zone` | no            | When the recompute wrote this row.                                                                |
| `created_at`         | `timestamp with time zone` | no            | When the row was created.                                                                         |
| `updated_at`         | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                                         |

### `derived.contact_facts`

Per contact numbers for a launch. Powers the Contacts, Multi-Partner and No Source tabs.

| Column                   | Type                       | Empty allowed | Meaning                                                   |
| ------------------------ | -------------------------- | ------------- | --------------------------------------------------------- |
| `launch_id`              | `uuid`                     | no            | The launch this row belongs to.                           |
| `contact_id`             | `uuid`                     | no            | The contact this row belongs to.                          |
| `is_registrant`          | `boolean`                  | no            | True when the contact registered for a feeder webinar.    |
| `first_reg_at`           | `timestamp with time zone` | yes           | First registration time.                                  |
| `first_reg_session`      | `text`                     | yes           | Session of the first registration.                        |
| `first_reg_multiplier`   | `numeric(5,2)`             | no            | Multiplier at the first registration.                     |
| `reg_points`             | `numeric(12,2)`            | no            | Opt-in points earned.                                     |
| `vip_points`             | `numeric(12,2)`            | no            | VIP points earned.                                        |
| `total_points`           | `numeric(12,2)`            | no            | All points earned.                                        |
| `vip_net`                | `integer`                  | no            | VIP tickets after refunds.                                |
| `vip_gross`              | `integer`                  | no            | VIP tickets before refunds.                               |
| `qual_tickets`           | `integer`                  | no            | Tickets sold inside a multiplier window.                  |
| `has_refund`             | `boolean`                  | no            | True when any purchase was refunded.                      |
| `revenue_all_cents`      | `bigint`                   | no            | All unrefunded revenue in cents.                          |
| `distinct_partner_count` | `integer`                  | no            | How many different partner codes touched the contact.     |
| `partner_chain`          | `jsonb`                    | no            | Partner codes in time order.                              |
| `utm_chain`              | `jsonb`                    | no            | UTM values in time order.                                 |
| `attended`               | `jsonb`                    | no            | Attendance flags by session and challenge day.            |
| `computed_at`            | `timestamp with time zone` | no            | When the recompute wrote this row.                        |
| `created_at`             | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`             | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `derived.final_standings`

Frozen final standings after the refund window, by an Exec action. Never recomputed. Nov 2026 final payouts come from the legacy system.

| Column              | Type                       | Empty allowed | Meaning                                                   |
| ------------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`                | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`         | `uuid`                     | no            | The launch this row belongs to.                           |
| `entry_code`        | `text`                     | no            | Partner code or group name.                               |
| `is_group`          | `boolean`                  | no            | True for a group entry.                                   |
| `member_codes`      | `text[]`                   | no            | Member codes of a group.                                  |
| `display_name`      | `text`                     | yes           | Name shown.                                               |
| `optins`            | `integer`                  | no            | Opt-ins counted for the board.                            |
| `registrants`       | `integer`                  | no            | All registrants.                                          |
| `vip_net`           | `integer`                  | no            | VIP tickets after refunds.                                |
| `qual_tickets`      | `integer`                  | no            | Qualifying tickets.                                       |
| `reg_points`        | `numeric(12,2)`            | no            | Opt-in points.                                            |
| `vip_points`        | `numeric(12,2)`            | no            | VIP points.                                               |
| `total_points`      | `numeric(12,2)`            | no            | Total points.                                             |
| `rank`              | `integer`                  | yes           | Final rank.                                               |
| `qualified`         | `boolean`                  | no            | True when qualified.                                      |
| `place`             | `integer`                  | yes           | Prize place.                                              |
| `prize_cents`       | `bigint`                   | no            | Leaderboard prize in cents.                               |
| `flash_cents`       | `bigint`                   | no            | Flash prizes in cents.                                    |
| `revenue_all_cents` | `bigint`                   | no            | All unrefunded revenue in cents.                          |
| `frozen_at`         | `timestamp with time zone` | no            | When the standings were frozen.                           |
| `frozen_by`         | `uuid`                     | yes           | Exec who froze them.                                      |
| `created_at`        | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`        | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `derived.flash_results`

Flash bonus progress and winners per round and tier.

| Column         | Type                       | Empty allowed | Meaning                                                          |
| -------------- | -------------------------- | ------------- | ---------------------------------------------------------------- |
| `id`           | `uuid`                     | no            | Unique row ID.                                                   |
| `launch_id`    | `uuid`                     | no            | The launch this row belongs to.                                  |
| `computed_at`  | `timestamp with time zone` | no            | When the snapshot was taken.                                     |
| `is_latest`    | `boolean`                  | no            | True for rows of the latest snapshot.                            |
| `round_code`   | `text`                     | no            | Flash round code.                                                |
| `tier_target`  | `integer`                  | no            | Tier target opt-ins.                                             |
| `entry_code`   | `text`                     | no            | Leaderboard entry code.                                          |
| `progress`     | `integer`                  | no            | Opt-ins inside the round.                                        |
| `reached_at`   | `timestamp with time zone` | yes           | When the entry reached the target.                               |
| `place`        | `integer`                  | yes           | Order of reaching the target. Winners are within the tier slots. |
| `amount_cents` | `bigint`                   | no            | Flash prize won in cents.                                        |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                        |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.        |

### `derived.leaderboard_snapshot`

Leaderboard rows. The latest snapshot per launch has is_latest true. Older snapshots stay for audit.

| Column              | Type                       | Empty allowed | Meaning                                                                          |
| ------------------- | -------------------------- | ------------- | -------------------------------------------------------------------------------- |
| `id`                | `uuid`                     | no            | Unique row ID.                                                                   |
| `launch_id`         | `uuid`                     | no            | The launch this row belongs to.                                                  |
| `computed_at`       | `timestamp with time zone` | no            | When the snapshot was taken.                                                     |
| `is_latest`         | `boolean`                  | no            | True for rows of the latest snapshot.                                            |
| `entry_code`        | `text`                     | no            | Partner code, or group name for a group entry.                                   |
| `is_group`          | `boolean`                  | no            | True for a partner group entry.                                                  |
| `member_codes`      | `text[]`                   | no            | Member partner codes of a group.                                                 |
| `display_name`      | `text`                     | yes           | Name shown on the board.                                                         |
| `optins`            | `integer`                  | no            | Opt-ins counted for the board (contacts whose first registration earned points). |
| `registrants`       | `integer`                  | no            | All registrants.                                                                 |
| `vip_net`           | `integer`                  | no            | VIP tickets after refunds.                                                       |
| `qual_tickets`      | `integer`                  | no            | Qualifying tickets.                                                              |
| `reg_points`        | `numeric(12,2)`            | no            | Opt-in points.                                                                   |
| `vip_points`        | `numeric(12,2)`            | no            | VIP points.                                                                      |
| `total_points`      | `numeric(12,2)`            | no            | Total points.                                                                    |
| `rank`              | `integer`                  | yes           | Rank. Ties on points and tickets share a rank. Empty for 0 points.               |
| `qualified`         | `boolean`                  | no            | True with enough qualifying tickets.                                             |
| `to_qualify`        | `integer`                  | no            | Tickets still needed to qualify.                                                 |
| `place`             | `integer`                  | yes           | Prize place, for qualified entries only.                                         |
| `prize_cents`       | `bigint`                   | no            | Leaderboard prize in cents.                                                      |
| `revenue_all_cents` | `bigint`                   | no            | All unrefunded revenue in cents.                                                 |
| `contacts`          | `integer`                  | no            | Unique contacts credited.                                                        |
| `rpl_cents`         | `bigint`                   | no            | Revenue per lead in cents.                                                       |
| `created_at`        | `timestamp with time zone` | no            | When the row was created.                                                        |
| `updated_at`        | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                        |

### `derived.recompute_state`

Whether a launch needs a recompute, and how the last one went.

| Column             | Type                       | Empty allowed | Meaning                                                   |
| ------------------ | -------------------------- | ------------- | --------------------------------------------------------- |
| `launch_id`        | `uuid`                     | no            | The launch this row belongs to.                           |
| `is_dirty`         | `boolean`                  | no            | True when new data arrived since the last recompute.      |
| `dirty_since`      | `timestamp with time zone` | yes           | When the launch became dirty.                             |
| `last_started_at`  | `timestamp with time zone` | yes           | Start of the last recompute.                              |
| `last_finished_at` | `timestamp with time zone` | yes           | End of the last successful recompute.                     |
| `last_duration_ms` | `integer`                  | yes           | Length of the last recompute in milliseconds.             |
| `last_error`       | `text`                     | yes           | Error of the last failed recompute.                       |
| `created_at`       | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`       | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `derived.sale_facts`

One row per payment with every classification the engine makes.

| Column                 | Type                       | Empty allowed | Meaning                                                           |
| ---------------------- | -------------------------- | ------------- | ----------------------------------------------------------------- |
| `sale_table`           | `core.sale_kind`           | no            | Sale table of the payment.                                        |
| `sale_id`              | `uuid`                     | no            | ID of the payment row.                                            |
| `launch_id`            | `uuid`                     | no            | The launch this row belongs to.                                   |
| `contact_id`           | `uuid`                     | yes           | The contact this row belongs to.                                  |
| `is_vip`               | `boolean`                  | no            | True for a VIP sale.                                              |
| `is_back_end`          | `boolean`                  | no            | True for a back end sale.                                         |
| `is_balance`           | `boolean`                  | no            | True for a balance payment.                                       |
| `offer_name`           | `text`                     | yes           | Deposit or balance offer name, or "Re-sit (plan not recognised)". |
| `never_credit_partner` | `boolean`                  | no            | True when the sale is never credited to a partner (re-sits).      |
| `tickets`              | `integer`                  | no            | VIP tickets the payment counts as.                                |
| `is_bundle`            | `boolean`                  | no            | True for a 2 ticket bundle.                                       |
| `is_duplicate`         | `boolean`                  | no            | True for a repeat of an earlier payment. Counted once.            |
| `refunded_by`          | `uuid`                     | yes           | The refund that cancelled this payment.                           |
| `multiplier`           | `numeric(5,2)`             | no            | Points multiplier at the time of the sale.                        |
| `vip_points`           | `numeric(12,2)`            | no            | Points earned: 30 x multiplier x tickets, 0 when refunded.        |
| `commission_pct`       | `numeric(6,3)`             | yes           | Commission percent applied.                                       |
| `commission_cents`     | `bigint`                   | no            | Commission earned in cents.                                       |
| `computed_at`          | `timestamp with time zone` | no            | When the recompute wrote this row.                                |
| `created_at`           | `timestamp with time zone` | no            | When the row was created.                                         |
| `updated_at`           | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.         |

## Schema `ads`

### `ads.daily_stats`

Paid ads numbers per ad per day. Upserted, because Meta numbers change during the day.

| Column          | Type                       | Empty allowed | Meaning                                                   |
| --------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`            | `uuid`                     | no            | Unique row ID.                                            |
| `launch_id`     | `uuid`                     | no            | The launch this row belongs to.                           |
| `stat_date`     | `date`                     | no            | Day of the stats.                                         |
| `campaign_name` | `text`                     | no            | Campaign name. Matched to utm_campaign.                   |
| `campaign_id`   | `text`                     | yes           | Campaign ID.                                              |
| `adset_name`    | `text`                     | yes           | Ad set name. Matched to utm_medium.                       |
| `adset_id`      | `text`                     | yes           | Ad set ID.                                                |
| `ad_name`       | `text`                     | yes           | Ad name. Matched to utm_content.                          |
| `ad_id`         | `text`                     | yes           | Ad ID.                                                    |
| `spend_cents`   | `bigint`                   | no            | Spend in cents.                                           |
| `impressions`   | `bigint`                   | no            | Impressions.                                              |
| `link_clicks`   | `bigint`                   | no            | Link clicks.                                              |
| `raw_event_id`  | `uuid`                     | yes           | Latest webhook that updated this row.                     |
| `created_at`    | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`    | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `ads.previous_vip_buyers`

VIP buyers of earlier promos. Shown on the VIP Tickets card. A buyer counts once. Exec only.

| Column         | Type                       | Empty allowed | Meaning                                                    |
| -------------- | -------------------------- | ------------- | ---------------------------------------------------------- |
| `id`           | `uuid`                     | no            | Unique row ID.                                             |
| `promo_label`  | `text`                     | no            | Earlier promo, split by date using config.previous_promos. |
| `purchased_on` | `date`                     | no            | Purchase date.                                             |
| `name`         | `text`                     | yes           | Buyer name.                                                |
| `email`        | `citext`                   | yes           | Buyer email.                                               |
| `email_key`    | `text`                     | yes           | Matching key for the email.                                |
| `phone`        | `text`                     | yes           | Buyer phone.                                               |
| `phone_key`    | `text`                     | yes           | Matching key for the phone.                                |
| `raw_event_id` | `uuid`                     | yes           | Import event that added the row.                           |
| `created_at`   | `timestamp with time zone` | no            | When the row was created.                                  |
| `updated_at`   | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.  |

## Schema `app`

### `app.audit_log`

Every admin change, override, replay, freeze and export. Append only.

| Column          | Type                       | Empty allowed | Meaning                                                              |
| --------------- | -------------------------- | ------------- | -------------------------------------------------------------------- |
| `id`            | `uuid`                     | no            | Unique row ID.                                                       |
| `actor_user_id` | `uuid`                     | yes           | Who did it.                                                          |
| `action`        | `text`                     | no            | What they did, for example update, override, replay, freeze, export. |
| `entity`        | `text`                     | no            | Table or thing changed, for example config.prizes.                   |
| `entity_id`     | `text`                     | yes           | ID of the changed row.                                               |
| `before`        | `jsonb`                    | yes           | Row before the change.                                               |
| `after`         | `jsonb`                    | yes           | Row after the change.                                                |
| `ip`            | `inet`                     | yes           | IP address of the request.                                           |
| `at`            | `timestamp with time zone` | no            | When it happened.                                                    |

### `app.users`

Dashboard users. Role and partner are added to the login token by the access token hook (Phase 5). Created by hand by an admin.

| Column          | Type                       | Empty allowed | Meaning                                                                                |
| --------------- | -------------------------- | ------------- | -------------------------------------------------------------------------------------- |
| `user_id`       | `uuid`                     | no            | The Supabase Auth user.                                                                |
| `username`      | `citext`                   | no            | Sign in name, for example exec, or a partner code. Super admin signs in with an email. |
| `role`          | `app.app_role`             | no            | What the user may see.                                                                 |
| `partner_id`    | `uuid`                     | yes           | Partner the user belongs to. Required for partners, empty for everyone else.           |
| `display_name`  | `text`                     | yes           | Name shown in the app.                                                                 |
| `is_active`     | `boolean`                  | no            | False blocks sign in.                                                                  |
| `last_login_at` | `timestamp with time zone` | yes           | Last successful sign in.                                                               |
| `created_at`    | `timestamp with time zone` | no            | When the row was created.                                                              |
| `updated_at`    | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger.                              |

## Schema `ops`

### `ops.alerts`

Problems for an admin. One open alert per kind; repeats raise the count. Shown in the admin area.

| Column          | Type                       | Empty allowed | Meaning                                                   |
| --------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`            | `uuid`                     | no            | Unique row ID.                                            |
| `kind`          | `text`                     | no            | Alert kind, for example source_silence_ghl.               |
| `severity`      | `ops.alert_severity`       | no            | How urgent.                                               |
| `message`       | `text`                     | no            | Plain English message.                                    |
| `first_seen_at` | `timestamp with time zone` | no            | First time seen.                                          |
| `last_seen_at`  | `timestamp with time zone` | no            | Latest time seen.                                         |
| `count`         | `integer`                  | no            | How many times seen while open.                           |
| `resolved_at`   | `timestamp with time zone` | yes           | When resolved.                                            |
| `resolved_by`   | `uuid`                     | yes           | Who resolved it.                                          |
| `created_at`    | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`    | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `ops.job_runs`

Every scheduled job run, with timing and counts.

| Column        | Type                       | Empty allowed | Meaning                                                   |
| ------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`          | `uuid`                     | no            | Unique row ID.                                            |
| `job`         | `text`                     | no            | Job name, for example recompute.                          |
| `launch_id`   | `uuid`                     | yes           | The launch this row belongs to.                           |
| `started_at`  | `timestamp with time zone` | no            | Start time.                                               |
| `finished_at` | `timestamp with time zone` | yes           | End time.                                                 |
| `status`      | `ops.job_status`           | no            | Run state.                                                |
| `rows_in`     | `integer`                  | yes           | Rows read.                                                |
| `rows_out`    | `integer`                  | yes           | Rows written.                                             |
| `error`       | `text`                     | yes           | Error message when the run failed.                        |
| `meta`        | `jsonb`                    | no            | Extra run details, for example CPU time.                  |
| `created_at`  | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`  | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |

### `ops.review_queue`

Items that need a human decision, such as an unknown plan or a payment with no contact.

| Column            | Type                       | Empty allowed | Meaning                                                   |
| ----------------- | -------------------------- | ------------- | --------------------------------------------------------- |
| `id`              | `uuid`                     | no            | Unique row ID.                                            |
| `kind`            | `ops.review_kind`          | no            | What needs review.                                        |
| `launch_id`       | `uuid`                     | yes           | The launch this row belongs to.                           |
| `ref_table`       | `text`                     | no            | Table of the row in question.                             |
| `ref_id`          | `uuid`                     | no            | ID of the row in question.                                |
| `details`         | `jsonb`                    | no            | Details for the reviewer, personal data removed.          |
| `resolved_at`     | `timestamp with time zone` | yes           | When resolved.                                            |
| `resolved_by`     | `uuid`                     | yes           | Who resolved it.                                          |
| `resolution_note` | `text`                     | yes           | What was done.                                            |
| `created_at`      | `timestamp with time zone` | no            | When the row was created.                                 |
| `updated_at`      | `timestamp with time zone` | no            | When the row was last changed. Kept current by a trigger. |
