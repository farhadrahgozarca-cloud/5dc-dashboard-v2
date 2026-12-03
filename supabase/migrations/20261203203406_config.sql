-- config: launches and every rule that used to live in the legacy PS_CONFIG.
-- Each launch owns its rules. Rows are soft deleted (deleted_at) so history stays readable.

create type config.launch_status as enum ('draft', 'live', 'closed', 'archived');
comment on type config.launch_status is 'Life cycle of a launch: draft, live (taking traffic), closed (board closed), archived.';

create type config.product_category as enum ('vip_ticket', 'vip_upgrade', 'general_ticket', 'fe_other', 'be_product');
comment on type config.product_category is 'What a Whop product is. vip_upgrade is the General to VIP upgrade, which legacy does not count as a VIP sale.';

create type config.offer_kind as enum ('deposit', 'resit');
comment on type config.offer_kind is 'Back end offer type: a package deposit or a full price re-sit.';

create type config.source_rule_kind as enum ('internal_code', 'paid_code', 'paid_utm_source', 'own_channel', 'older_code_regex');
comment on type config.source_rule_kind is 'Kinds of attribution source rules taken from legacy PS_CONFIG.';

create type config.source_match as enum ('exact', 'prefix_dash', 'regex');
comment on type config.source_match is 'How a source rule value is compared: exact, exact or as a prefix followed by a dash, or a regular expression.';

create type config.test_filter_kind as enum ('partner_prefix', 'email_domain', 'name_regex');
comment on type config.test_filter_kind is 'Kinds of test row filters. Test rows are excluded everywhere.';

create table config.launches (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique,
  name text not null,
  ghl_launch_label text not null unique,
  timezone text not null default 'Europe/London',
  promo_starts_at timestamptz not null,
  board_closes_at timestamptz not null,
  board_closes_text text,
  qualify_tickets integer not null default 25 check (qualify_tickets >= 0),
  points_per_optin integer not null default 1 check (points_per_optin >= 0),
  points_per_vip_ticket integer not null default 30 check (points_per_vip_ticket >= 0),
  replay_opens_at timestamptz,
  replay_warning text,
  refund_window_ends_at timestamptz,
  is_current boolean not null default false,
  status config.launch_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint launches_board_after_start check (board_closes_at > promo_starts_at)
);
create unique index launches_one_current on config.launches (is_current) where is_current and deleted_at is null;
comment on table config.launches is 'One row per promo launch, for example "5DC November 2026". Replaces PS_CONFIG.launches.';
comment on column config.launches.slug is 'Short unique name used in links, for example 5dc-nov-2026.';
comment on column config.launches.name is 'Display name of the launch.';
comment on column config.launches.ghl_launch_label is 'The exact value GHL sends in the Promo launch field for this launch.';
comment on column config.launches.timezone is 'Time zone the business windows are defined in. Europe/London for 5DC.';
comment on column config.launches.promo_starts_at is 'When the promo opens and points start.';
comment on column config.launches.board_closes_at is 'When the leaderboard closes. Nothing after this earns points.';
comment on column config.launches.board_closes_text is 'How the closing time is written for people, for example "Monday 16 November 2026, 4pm UK (11:00 ET)".';
comment on column config.launches.qualify_tickets is 'Qualifying VIP tickets an entry needs before it can win a leaderboard prize.';
comment on column config.launches.points_per_optin is 'Base points for a new opt-in, before the multiplier.';
comment on column config.launches.points_per_vip_ticket is 'Base points per unrefunded VIP ticket, before the multiplier.';
comment on column config.launches.replay_opens_at is 'When partners may start sending traffic to the replay page.';
comment on column config.launches.replay_warning is 'Warning shown with the replay link until replay_opens_at.';
comment on column config.launches.refund_window_ends_at is 'When the refund window closes. Final standings may be frozen after this.';
comment on column config.launches.is_current is 'True for the launch shown by default. Only one launch can be current.';
comment on column config.launches.status is 'Life cycle status of the launch.';

create table config.launch_sessions (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  short text not null,
  title text not null,
  event_label text not null,
  registered_before timestamptz,
  session_date date not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (launch_id, short)
);
create index launch_sessions_launch_id_idx on config.launch_sessions (launch_id);
comment on table config.launch_sessions is 'Feeder webinar sessions of a launch (Feeder, Encore 1, Encore 2). Replaces PS_CONFIG sessions.';
comment on column config.launch_sessions.short is 'Short session name, for example Encore 1.';
comment on column config.launch_sessions.title is 'Display title, for example "Encore 1 (Nov 12)".';
comment on column config.launch_sessions.event_label is 'Registration event name shown for this session.';
comment on column config.launch_sessions.registered_before is 'A registration before this time belongs to this session. Empty for the last session.';
comment on column config.launch_sessions.session_date is 'Date of the webinar. Its attendees show as a bar on this date in the daily chart.';
comment on column config.launch_sessions.sort_order is 'Display and matching order.';

create table config.multiplier_windows (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  multiplier numeric(5, 2) not null check (multiplier > 0),
  label text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint multiplier_windows_valid_range check (ends_at > starts_at),
  constraint multiplier_windows_no_overlap exclude using gist (
    launch_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (deleted_at is null)
);
comment on table config.multiplier_windows is 'Point multiplier windows. Start inclusive, end exclusive. Windows of one launch never overlap. Outside every window the multiplier is 0.';
comment on column config.multiplier_windows.starts_at is 'Start of the window, inclusive.';
comment on column config.multiplier_windows.ends_at is 'End of the window, exclusive.';
comment on column config.multiplier_windows.multiplier is 'Points multiplier inside the window, for example 2.';
comment on column config.multiplier_windows.label is 'How the window is written for people, for example "9 to 12 Nov".';

create index multiplier_windows_launch_id_idx on config.multiplier_windows (launch_id);

create table config.flash_rounds (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  code text not null,
  label text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (launch_id, code),
  constraint flash_rounds_valid_range check (ends_at > starts_at)
);
comment on table config.flash_rounds is 'Flash bonus rounds. New unique opt-ins inside the round count toward its tiers.';
comment on column config.flash_rounds.code is 'Round code, for example r1.';
comment on column config.flash_rounds.label is 'Display label of the round.';
comment on column config.flash_rounds.starts_at is 'Round start, inclusive.';
comment on column config.flash_rounds.ends_at is 'Round end, exclusive.';

create table config.flash_tiers (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references config.flash_rounds (id) on delete cascade,
  target integer not null check (target > 0),
  slots integer not null check (slots > 0),
  amount_cents bigint not null check (amount_cents >= 0),
  currency char(3) not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (round_id, target)
);
comment on table config.flash_tiers is 'Tiers of a flash round: the first N entries (slots) to reach the target opt-ins win the amount. Prizes stack.';
comment on column config.flash_tiers.round_id is 'The flash round this tier belongs to.';
comment on column config.flash_tiers.target is 'Opt-ins an entry needs inside the round.';
comment on column config.flash_tiers.slots is 'How many entries can win this tier.';
comment on column config.flash_tiers.amount_cents is 'Prize per winner, in cents.';

create table config.prizes (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  place integer not null check (place > 0),
  amount_cents bigint not null check (amount_cents >= 0),
  currency char(3) not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (launch_id, place)
);
comment on table config.prizes is 'Leaderboard prizes by place. They go down the list to qualified entries only.';
comment on column config.prizes.place is 'Prize place, 1 is first.';
comment on column config.prizes.amount_cents is 'Prize amount in cents.';

create table config.key_dates (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  on_date date not null,
  dow text not null,
  body text not null,
  is_last boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index key_dates_launch_id_idx on config.key_dates (launch_id);
comment on table config.key_dates is 'Key dates shown to partners on My Stats.';
comment on column config.key_dates.on_date is 'The date.';
comment on column config.key_dates.dow is 'Day of week label, for example Mon.';
comment on column config.key_dates.body is 'What happens that day.';
comment on column config.key_dates.is_last is 'True for the final date (highlighted).';
comment on column config.key_dates.sort_order is 'Display order.';

create table config.point_rule_texts (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  sort_order integer not null default 0,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index point_rule_texts_launch_id_idx on config.point_rule_texts (launch_id);
comment on table config.point_rule_texts is 'Plain English point rules shown to partners. Text only, the engine does not read it.';
comment on column config.point_rule_texts.sort_order is 'Display order.';
comment on column config.point_rule_texts.body is 'One rule line.';

create table config.faq_items (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  sort_order integer not null default 0,
  question text not null,
  answer text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index faq_items_launch_id_idx on config.faq_items (launch_id);
comment on table config.faq_items is 'Partner FAQ items. Filled from the legacy FAQ in Phase 6.';
comment on column config.faq_items.sort_order is 'Display order.';
comment on column config.faq_items.question is 'The question.';
comment on column config.faq_items.answer is 'The answer.';

create table config.products (
  id uuid primary key default gen_random_uuid(),
  whop_product_id text not null unique check (whop_product_id ~ '^prod_[A-Za-z0-9]+$'),
  name text not null,
  category config.product_category not null,
  is_vip boolean not null default false,
  is_front_end boolean not null default false,
  is_back_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint products_one_side check (not (is_front_end and is_back_end)),
  constraint products_vip_is_front_end check (not is_vip or is_front_end)
);
comment on table config.products is 'Whop products. Replaces PS_CONFIG vipProductIds, frontEndProductIds and backEndProductIds.';
comment on column config.products.whop_product_id is 'Whop product ID, for example prod_m6GsbVIqmVq6c.';
comment on column config.products.name is 'Product name.';
comment on column config.products.category is 'What the product is.';
comment on column config.products.is_vip is 'True when a paid purchase is a VIP sale (legacy vipProductIds). Earns points and front end commission.';
comment on column config.products.is_front_end is 'True for front end products (legacy frontEndProductIds).';
comment on column config.products.is_back_end is 'True for back end products (legacy backEndProductIds).';

create table config.offers (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  name text not null,
  kind config.offer_kind not null,
  package_price_cents bigint check (package_price_cents >= 0),
  never_credit_partner boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (launch_id, name)
);
comment on table config.offers is 'Back end deposit offers and re-sits. Replaces PS_CONFIG backendOffers and packagePrices.';
comment on column config.offers.name is 'Offer name as shown on the deposit cards, for example Initiate Deposit.';
comment on column config.offers.kind is 'Deposit or re-sit.';
comment on column config.offers.package_price_cents is 'Full package price per unrefunded deposit, in cents. Used by the Total Backend Package Price card.';
comment on column config.offers.never_credit_partner is 'True for previous students'' re-sits. Never credited to a partner.';
comment on column config.offers.sort_order is 'Display order.';

create table config.balance_offers (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  name text not null,
  ghl_event_text text not null,
  never_credit_partner boolean not null default false,
  hidden boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (launch_id, name)
);
comment on table config.balance_offers is 'Balance payment offers (payments after a deposit). Replaces PS_CONFIG balanceOffers. Recognised by GHL event name until Whop plan IDs exist.';
comment on column config.balance_offers.name is 'Offer name, for example Master.';
comment on column config.balance_offers.ghl_event_text is 'Text the GHL event name contains, for example "Backend Sale - Master".';
comment on column config.balance_offers.never_credit_partner is 'True for re-sits. Never credited to a partner.';
comment on column config.balance_offers.hidden is 'True when recognised but not shown or totalled (re-sits are paid in full).';
comment on column config.balance_offers.sort_order is 'Display order.';

create table config.plans (
  id uuid primary key default gen_random_uuid(),
  whop_plan_id text not null unique check (whop_plan_id ~ '^plan_[A-Za-z0-9]+$'),
  product_id uuid not null references config.products (id) on delete restrict,
  name text,
  offer_id uuid references config.offers (id) on delete restrict,
  balance_offer_id uuid references config.balance_offers (id) on delete restrict,
  price_cents bigint check (price_cents >= 0),
  is_paid_media_plan boolean not null default false,
  is_unknown boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint plans_one_offer check (num_nonnulls(offer_id, balance_offer_id) <= 1)
);
create index plans_product_id_idx on config.plans (product_id);
create index plans_offer_id_idx on config.plans (offer_id);
create index plans_balance_offer_id_idx on config.plans (balance_offer_id);
comment on table config.plans is 'Whop plans (checkout links). A back end plan points to a deposit offer or a balance offer. Unknown back end plans go to the review queue.';
comment on column config.plans.whop_plan_id is 'Whop plan ID, for example plan_dKB1eKV0WyQSm.';
comment on column config.plans.product_id is 'The product this plan sells.';
comment on column config.plans.name is 'Checkout name from the Whop Products tab.';
comment on column config.plans.offer_id is 'Deposit or re-sit offer this plan pays for, if any.';
comment on column config.plans.balance_offer_id is 'Balance offer this plan pays for, if any.';
comment on column config.plans.price_cents is 'Plan price in cents, when known.';
comment on column config.plans.is_paid_media_plan is 'True for Paid funnel plans. A purchase on one credits the buyer to Paid Media (attribution rule 4).';
comment on column config.plans.is_unknown is 'True for a plan seen in a payment but not yet set up by an admin.';
comment on column config.plans.is_archived is 'True for a plan no longer sold. Old payments on it still count.';

create table config.ticket_rules (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  product_id uuid references config.products (id) on delete restrict,
  plan_id uuid references config.plans (id) on delete restrict,
  amount_cents bigint check (amount_cents >= 0),
  tickets integer not null check (tickets > 0),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint ticket_rules_has_match check (plan_id is not null or amount_cents is not null)
);
create index ticket_rules_launch_id_idx on config.ticket_rules (launch_id);
create index ticket_rules_product_id_idx on config.ticket_rules (product_id);
create index ticket_rules_plan_id_idx on config.ticket_rules (plan_id);
comment on table config.ticket_rules is 'How many tickets a VIP payment is worth when it is not 1. Matches by plan, or by amount on a product (empty product means any VIP product). Replaces PS_CONFIG bundle.';
comment on column config.ticket_rules.product_id is 'Product the rule applies to. Empty means any VIP product.';
comment on column config.ticket_rules.plan_id is 'Plan the rule applies to, when matching by plan.';
comment on column config.ticket_rules.amount_cents is 'Payment amount the rule applies to, when matching by amount.';
comment on column config.ticket_rules.tickets is 'Tickets the payment counts as. Revenue stays the amount paid.';
comment on column config.ticket_rules.note is 'Why the rule exists.';

create table config.source_rules (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  kind config.source_rule_kind not null,
  value text not null,
  match config.source_match not null default 'exact',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (launch_id, kind, value)
);
comment on table config.source_rules is 'Attribution source rules: internal and paid codes, paid utm sources, Peter''s own channels and the older promo code pattern.';
comment on column config.source_rules.kind is 'Which rule list this value belongs to.';
comment on column config.source_rules.value is 'The code, utm value or regular expression.';
comment on column config.source_rules.match is 'How the value is compared.';
comment on column config.source_rules.sort_order is 'Order within the list.';

create table config.test_filters (
  id uuid primary key default gen_random_uuid(),
  kind config.test_filter_kind not null,
  value text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (kind, value)
);
comment on table config.test_filters is 'Test row filters, used for every launch. Rows matching any filter are excluded everywhere.';
comment on column config.test_filters.kind is 'What the filter checks.';
comment on column config.test_filters.value is 'Prefix, email domain or regular expression.';

create table config.paid_ad_exclusions (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  campaign_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (launch_id, campaign_name)
);
comment on table config.paid_ad_exclusions is 'Ad campaigns left out of the Paid Ads tab, for example Triton_Test.';
comment on column config.paid_ad_exclusions.campaign_name is 'Exact campaign name to leave out.';

create table config.paid_baselines (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  label text not null,
  spend_cents bigint not null check (spend_cents >= 0),
  fe_revenue_cents bigint not null check (fe_revenue_cents >= 0),
  deposits_cents bigint not null check (deposits_cents >= 0),
  backend_cents bigint not null check (backend_cents >= 0),
  lead_to_vip numeric(6, 4) not null check (lead_to_vip between 0 and 1),
  vip_to_deposit numeric(6, 4) not null check (vip_to_deposit between 0 and 1),
  deposit_to_backend numeric(6, 4) not null check (deposit_to_backend between 0 and 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (launch_id, label)
);
comment on table config.paid_baselines is 'Paid stats of a previous promo, compared with the live promo on the Paid Ads tab. Replaces PS_CONFIG paidCompare.';
comment on column config.paid_baselines.label is 'Name of the earlier promo, for example June Event.';
comment on column config.paid_baselines.spend_cents is 'Ad spend in cents.';
comment on column config.paid_baselines.fe_revenue_cents is 'Front end revenue in cents.';
comment on column config.paid_baselines.deposits_cents is 'Back end deposits in cents.';
comment on column config.paid_baselines.backend_cents is 'Back end revenue in cents.';
comment on column config.paid_baselines.lead_to_vip is 'Lead to VIP rate as a fraction (0.17 is 17 percent).';
comment on column config.paid_baselines.vip_to_deposit is 'VIP to deposit rate as a fraction.';
comment on column config.paid_baselines.deposit_to_backend is 'Deposit to back end rate as a fraction.';

create table config.previous_promos (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  ends_month date check (ends_month is null or extract(day from ends_month) = 1),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
comment on table config.previous_promos is 'Earlier promos used to split previous VIP buyers by date. Replaces PS_CONFIG prevPromos.';
comment on column config.previous_promos.label is 'Promo name, for example Oct 2025.';
comment on column config.previous_promos.ends_month is 'First day of the last month of the promo. Empty for the latest promo (takes everything after).';
comment on column config.previous_promos.sort_order is 'Order, oldest first.';

create table config.app_settings (
  key text primary key,
  value jsonb not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
comment on table config.app_settings is 'Small app wide settings such as the logo URL and the GHL contact link base.';
comment on column config.app_settings.key is 'Setting name.';
comment on column config.app_settings.value is 'Setting value as JSON.';
comment on column config.app_settings.description is 'What the setting does.';
