-- derived: engine output, written only by the recompute job.
-- ads: paid ads stats and previous VIP buyers.
-- app: dashboard users and the audit log.
-- ops: job runs, alerts and the review queue.

-- app first, because other tables point at dashboard users.

create type app.app_role as enum ('super_admin', 'exec', 'team', 'manager', 'partner');
comment on type app.app_role is 'Dashboard roles. super_admin is Exec plus user management. team is Peter''s team and sees the Exec view. manager is the Affiliate Manager.';

create table app.users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username extensions.citext not null unique check (username ~ '^[A-Za-z0-9._@+-]{3,64}$'),
  role app.app_role not null,
  partner_id uuid references core.partners (id) on delete restrict,
  display_name text,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_partner_role check ((role = 'partner') = (partner_id is not null))
);
create index users_partner_id_idx on app.users (partner_id);
comment on table app.users is 'Dashboard users. Role and partner are added to the login token by the access token hook (Phase 5). Created by hand by an admin.';
comment on column app.users.user_id is 'The Supabase Auth user.';
comment on column app.users.username is 'Sign in name, for example exec, or a partner code. Super admin signs in with an email.';
comment on column app.users.role is 'What the user may see.';
comment on column app.users.partner_id is 'Partner the user belongs to. Required for partners, empty for everyone else.';
comment on column app.users.display_name is 'Name shown in the app.';
comment on column app.users.is_active is 'False blocks sign in.';
comment on column app.users.last_login_at is 'Last successful sign in.';

create table app.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  before jsonb,
  after jsonb,
  ip inet,
  at timestamptz not null default now()
);
create index audit_log_actor_idx on app.audit_log (actor_user_id);
create index audit_log_entity_idx on app.audit_log (entity, entity_id);
create index audit_log_at_brin on app.audit_log using brin (at);
comment on table app.audit_log is 'Every admin change, override, replay, freeze and export. Append only.';
comment on column app.audit_log.actor_user_id is 'Who did it.';
comment on column app.audit_log.action is 'What they did, for example update, override, replay, freeze, export.';
comment on column app.audit_log.entity is 'Table or thing changed, for example config.prizes.';
comment on column app.audit_log.entity_id is 'ID of the changed row.';
comment on column app.audit_log.before is 'Row before the change.';
comment on column app.audit_log.after is 'Row after the change.';
comment on column app.audit_log.ip is 'IP address of the request.';
comment on column app.audit_log.at is 'When it happened.';

create or replace function app.block_audit_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'app.audit_log is append only' using errcode = 'insufficient_privilege';
end;
$$;
comment on function app.block_audit_changes() is 'Trigger helper. Refuses updates and deletes on the audit log.';

create trigger audit_log_append_only
before update or delete on app.audit_log
for each row execute function app.block_audit_changes();

-- derived

create type derived.owner_group as enum ('affiliate', 'internal', 'paid', 'none');
comment on type derived.owner_group is 'Who gets credit for a contact: an affiliate partner, Peter''s list, Paid Media, or no source.';

create type derived.attribution_rule as enum (
  'r01_partner_code', 'r02_same_email_code', 'r03_utm_source', 'r04_paid_plan', 'r05_paid_utm',
  'r06_exact_email', 'r07_full_name', 'r08_email_one_off', 'r09_first_last_name',
  'r10_receipt_id', 'r11_gmail_key', 'r12_local_part', 'r13_soft_app',
  'r14_older_code', 'r15_own_channel', 'manual', 'none'
);
comment on type derived.attribution_rule is 'The attribution rule that decided a contact''s owner. Rules 1 to 15 follow the legacy engine. manual is an Exec override.';

create type derived.commission_kind as enum ('fe_pct', 'epl', 'be_pct', 'prize', 'flash');
comment on type derived.commission_kind is 'Kinds of partner earnings.';

create type derived.commission_status as enum ('pending', 'approved', 'paid', 'void');
comment on type derived.commission_status is 'Payout state. Back end commission stays pending until accounting approves.';

create table derived.contact_attribution (
  launch_id uuid not null references config.launches (id) on delete cascade,
  contact_id uuid not null references core.contacts (id) on delete cascade,
  owner_group derived.owner_group not null,
  partner_id uuid references core.partners (id) on delete set null,
  owner_code text,
  legacy_code text,
  rule derived.attribution_rule not null,
  matched_contact_id uuid references core.contacts (id) on delete set null,
  channel text,
  live_no_reg boolean not null default false,
  computed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (launch_id, contact_id)
);
create index contact_attribution_owner_idx on derived.contact_attribution (launch_id, owner_group);
create index contact_attribution_partner_idx on derived.contact_attribution (launch_id, partner_id);
create index contact_attribution_contact_id_idx on derived.contact_attribution (contact_id);
create index contact_attribution_partner_id_idx on derived.contact_attribution (partner_id);
create index contact_attribution_matched_contact_id_idx on derived.contact_attribution (matched_contact_id);
comment on table derived.contact_attribution is 'Who owns each contact for a launch, and which rule decided it.';
comment on column derived.contact_attribution.owner_group is 'Owner group.';
comment on column derived.contact_attribution.partner_id is 'Owning partner, when the owner is a partner in the Partner List.';
comment on column derived.contact_attribution.owner_code is 'Code credited, as legacy shows it.';
comment on column derived.contact_attribution.legacy_code is 'Code kept for display when credited to Peter''s list, for example a previous 5DC partner code.';
comment on column derived.contact_attribution.rule is 'Rule that decided the owner.';
comment on column derived.contact_attribution.matched_contact_id is 'For matching rules 2 and 6 to 13: the contact whose source was copied.';
comment on column derived.contact_attribution.channel is 'Peter''s own channel name for rule 15.';
comment on column derived.contact_attribution.live_no_reg is 'True for a No Source contact who bought a VIP ticket on a live webinar page with no registration.';
comment on column derived.contact_attribution.computed_at is 'When the recompute wrote this row.';

create table derived.attribution_overrides (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  contact_id uuid not null references core.contacts (id) on delete cascade,
  owner_group derived.owner_group not null,
  partner_id uuid references core.partners (id) on delete restrict,
  reason text not null check (length(btrim(reason)) > 0),
  created_by uuid references auth.users (id) on delete set null,
  revoked_at timestamptz,
  revoked_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index attribution_overrides_one_active on derived.attribution_overrides (launch_id, contact_id) where revoked_at is null;
create index attribution_overrides_launch_id_idx on derived.attribution_overrides (launch_id);
create index attribution_overrides_contact_id_idx on derived.attribution_overrides (contact_id);
create index attribution_overrides_partner_id_idx on derived.attribution_overrides (partner_id);
create index attribution_overrides_created_by_idx on derived.attribution_overrides (created_by);
create index attribution_overrides_revoked_by_idx on derived.attribution_overrides (revoked_by);
comment on table derived.attribution_overrides is 'Exec manual owner changes. An active override beats every rule. Every change goes to the audit log.';
comment on column derived.attribution_overrides.owner_group is 'Owner group to force.';
comment on column derived.attribution_overrides.partner_id is 'Partner to credit, when the owner is a partner.';
comment on column derived.attribution_overrides.reason is 'Why the override was made. Required.';
comment on column derived.attribution_overrides.created_by is 'Exec who made it.';
comment on column derived.attribution_overrides.revoked_at is 'When it was withdrawn. Empty while active.';
comment on column derived.attribution_overrides.revoked_by is 'Exec who withdrew it.';

create table derived.sale_facts (
  sale_table core.sale_kind not null,
  sale_id uuid not null,
  launch_id uuid not null references config.launches (id) on delete cascade,
  contact_id uuid references core.contacts (id) on delete cascade,
  is_vip boolean not null default false,
  is_back_end boolean not null default false,
  is_balance boolean not null default false,
  offer_name text,
  never_credit_partner boolean not null default false,
  tickets integer not null default 0 check (tickets >= 0),
  is_bundle boolean not null default false,
  is_duplicate boolean not null default false,
  refunded_by uuid references core.refunds (id) on delete set null,
  multiplier numeric(5, 2) not null default 0,
  vip_points numeric(12, 2) not null default 0,
  commission_pct numeric(6, 3),
  commission_cents bigint not null default 0,
  computed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (sale_table, sale_id)
);
create index sale_facts_launch_contact_idx on derived.sale_facts (launch_id, contact_id);
create index sale_facts_launch_vip_idx on derived.sale_facts (launch_id, is_vip);
create index sale_facts_launch_back_end_idx on derived.sale_facts (launch_id, is_back_end);
create index sale_facts_contact_id_idx on derived.sale_facts (contact_id);
create index sale_facts_refunded_by_idx on derived.sale_facts (refunded_by);
comment on table derived.sale_facts is 'One row per payment with every classification the engine makes.';
comment on column derived.sale_facts.sale_table is 'Sale table of the payment.';
comment on column derived.sale_facts.sale_id is 'ID of the payment row.';
comment on column derived.sale_facts.is_vip is 'True for a VIP sale.';
comment on column derived.sale_facts.is_back_end is 'True for a back end sale.';
comment on column derived.sale_facts.is_balance is 'True for a balance payment.';
comment on column derived.sale_facts.offer_name is 'Deposit or balance offer name, or "Re-sit (plan not recognised)".';
comment on column derived.sale_facts.never_credit_partner is 'True when the sale is never credited to a partner (re-sits).';
comment on column derived.sale_facts.tickets is 'VIP tickets the payment counts as.';
comment on column derived.sale_facts.is_bundle is 'True for a 2 ticket bundle.';
comment on column derived.sale_facts.is_duplicate is 'True for a repeat of an earlier payment. Counted once.';
comment on column derived.sale_facts.refunded_by is 'The refund that cancelled this payment.';
comment on column derived.sale_facts.multiplier is 'Points multiplier at the time of the sale.';
comment on column derived.sale_facts.vip_points is 'Points earned: 30 x multiplier x tickets, 0 when refunded.';
comment on column derived.sale_facts.commission_pct is 'Commission percent applied.';
comment on column derived.sale_facts.commission_cents is 'Commission earned in cents.';
comment on column derived.sale_facts.computed_at is 'When the recompute wrote this row.';

create table derived.contact_facts (
  launch_id uuid not null references config.launches (id) on delete cascade,
  contact_id uuid not null references core.contacts (id) on delete cascade,
  is_registrant boolean not null default false,
  first_reg_at timestamptz,
  first_reg_session text,
  first_reg_multiplier numeric(5, 2) not null default 0,
  reg_points numeric(12, 2) not null default 0,
  vip_points numeric(12, 2) not null default 0,
  total_points numeric(12, 2) not null default 0,
  vip_net integer not null default 0,
  vip_gross integer not null default 0,
  qual_tickets integer not null default 0,
  has_refund boolean not null default false,
  revenue_all_cents bigint not null default 0,
  distinct_partner_count integer not null default 0,
  partner_chain jsonb not null default '[]'::jsonb,
  utm_chain jsonb not null default '[]'::jsonb,
  attended jsonb not null default '{}'::jsonb,
  computed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (launch_id, contact_id)
);
create index contact_facts_contact_id_idx on derived.contact_facts (contact_id);
comment on table derived.contact_facts is 'Per contact numbers for a launch. Powers the Contacts, Multi-Partner and No Source tabs.';
comment on column derived.contact_facts.is_registrant is 'True when the contact registered for a feeder webinar.';
comment on column derived.contact_facts.first_reg_at is 'First registration time.';
comment on column derived.contact_facts.first_reg_session is 'Session of the first registration.';
comment on column derived.contact_facts.first_reg_multiplier is 'Multiplier at the first registration.';
comment on column derived.contact_facts.reg_points is 'Opt-in points earned.';
comment on column derived.contact_facts.vip_points is 'VIP points earned.';
comment on column derived.contact_facts.total_points is 'All points earned.';
comment on column derived.contact_facts.vip_net is 'VIP tickets after refunds.';
comment on column derived.contact_facts.vip_gross is 'VIP tickets before refunds.';
comment on column derived.contact_facts.qual_tickets is 'Tickets sold inside a multiplier window.';
comment on column derived.contact_facts.has_refund is 'True when any purchase was refunded.';
comment on column derived.contact_facts.revenue_all_cents is 'All unrefunded revenue in cents.';
comment on column derived.contact_facts.distinct_partner_count is 'How many different partner codes touched the contact.';
comment on column derived.contact_facts.partner_chain is 'Partner codes in time order.';
comment on column derived.contact_facts.utm_chain is 'UTM values in time order.';
comment on column derived.contact_facts.attended is 'Attendance flags by session and challenge day.';
comment on column derived.contact_facts.computed_at is 'When the recompute wrote this row.';

create table derived.leaderboard_snapshot (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  computed_at timestamptz not null,
  is_latest boolean not null default true,
  entry_code text not null,
  is_group boolean not null default false,
  member_codes text[] not null default '{}',
  display_name text,
  optins integer not null default 0,
  registrants integer not null default 0,
  vip_net integer not null default 0,
  qual_tickets integer not null default 0,
  reg_points numeric(12, 2) not null default 0,
  vip_points numeric(12, 2) not null default 0,
  total_points numeric(12, 2) not null default 0,
  rank integer,
  qualified boolean not null default false,
  to_qualify integer not null default 0,
  place integer,
  prize_cents bigint not null default 0,
  revenue_all_cents bigint not null default 0,
  contacts integer not null default 0,
  rpl_cents bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (launch_id, computed_at, entry_code)
);
create index leaderboard_snapshot_latest_idx on derived.leaderboard_snapshot (launch_id, rank) where is_latest;
comment on table derived.leaderboard_snapshot is 'Leaderboard rows. The latest snapshot per launch has is_latest true. Older snapshots stay for audit.';
comment on column derived.leaderboard_snapshot.computed_at is 'When the snapshot was taken.';
comment on column derived.leaderboard_snapshot.is_latest is 'True for rows of the latest snapshot.';
comment on column derived.leaderboard_snapshot.entry_code is 'Partner code, or group name for a group entry.';
comment on column derived.leaderboard_snapshot.is_group is 'True for a partner group entry.';
comment on column derived.leaderboard_snapshot.member_codes is 'Member partner codes of a group.';
comment on column derived.leaderboard_snapshot.display_name is 'Name shown on the board.';
comment on column derived.leaderboard_snapshot.optins is 'Opt-ins counted for the board (contacts whose first registration earned points).';
comment on column derived.leaderboard_snapshot.registrants is 'All registrants.';
comment on column derived.leaderboard_snapshot.vip_net is 'VIP tickets after refunds.';
comment on column derived.leaderboard_snapshot.qual_tickets is 'Qualifying tickets.';
comment on column derived.leaderboard_snapshot.reg_points is 'Opt-in points.';
comment on column derived.leaderboard_snapshot.vip_points is 'VIP points.';
comment on column derived.leaderboard_snapshot.total_points is 'Total points.';
comment on column derived.leaderboard_snapshot.rank is 'Rank. Ties on points and tickets share a rank. Empty for 0 points.';
comment on column derived.leaderboard_snapshot.qualified is 'True with enough qualifying tickets.';
comment on column derived.leaderboard_snapshot.to_qualify is 'Tickets still needed to qualify.';
comment on column derived.leaderboard_snapshot.place is 'Prize place, for qualified entries only.';
comment on column derived.leaderboard_snapshot.prize_cents is 'Leaderboard prize in cents.';
comment on column derived.leaderboard_snapshot.revenue_all_cents is 'All unrefunded revenue in cents.';
comment on column derived.leaderboard_snapshot.contacts is 'Unique contacts credited.';
comment on column derived.leaderboard_snapshot.rpl_cents is 'Revenue per lead in cents.';

create table derived.flash_results (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete cascade,
  computed_at timestamptz not null,
  is_latest boolean not null default true,
  round_code text not null,
  tier_target integer not null,
  entry_code text not null,
  progress integer not null default 0,
  reached_at timestamptz,
  place integer,
  amount_cents bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (launch_id, computed_at, round_code, tier_target, entry_code)
);
create index flash_results_latest_idx on derived.flash_results (launch_id, round_code, tier_target) where is_latest;
comment on table derived.flash_results is 'Flash bonus progress and winners per round and tier.';
comment on column derived.flash_results.computed_at is 'When the snapshot was taken.';
comment on column derived.flash_results.is_latest is 'True for rows of the latest snapshot.';
comment on column derived.flash_results.round_code is 'Flash round code.';
comment on column derived.flash_results.tier_target is 'Tier target opt-ins.';
comment on column derived.flash_results.entry_code is 'Leaderboard entry code.';
comment on column derived.flash_results.progress is 'Opt-ins inside the round.';
comment on column derived.flash_results.reached_at is 'When the entry reached the target.';
comment on column derived.flash_results.place is 'Order of reaching the target. Winners are within the tier slots.';
comment on column derived.flash_results.amount_cents is 'Flash prize won in cents.';

create table derived.final_standings (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  entry_code text not null,
  is_group boolean not null default false,
  member_codes text[] not null default '{}',
  display_name text,
  optins integer not null default 0,
  registrants integer not null default 0,
  vip_net integer not null default 0,
  qual_tickets integer not null default 0,
  reg_points numeric(12, 2) not null default 0,
  vip_points numeric(12, 2) not null default 0,
  total_points numeric(12, 2) not null default 0,
  rank integer,
  qualified boolean not null default false,
  place integer,
  prize_cents bigint not null default 0,
  flash_cents bigint not null default 0,
  revenue_all_cents bigint not null default 0,
  frozen_at timestamptz not null default now(),
  frozen_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (launch_id, entry_code)
);
create index final_standings_frozen_by_idx on derived.final_standings (frozen_by);
comment on table derived.final_standings is 'Frozen final standings after the refund window, by an Exec action. Never recomputed. Nov 2026 final payouts come from the legacy system.';
comment on column derived.final_standings.entry_code is 'Partner code or group name.';
comment on column derived.final_standings.is_group is 'True for a group entry.';
comment on column derived.final_standings.member_codes is 'Member codes of a group.';
comment on column derived.final_standings.display_name is 'Name shown.';
comment on column derived.final_standings.optins is 'Opt-ins counted for the board.';
comment on column derived.final_standings.registrants is 'All registrants.';
comment on column derived.final_standings.vip_net is 'VIP tickets after refunds.';
comment on column derived.final_standings.qual_tickets is 'Qualifying tickets.';
comment on column derived.final_standings.reg_points is 'Opt-in points.';
comment on column derived.final_standings.vip_points is 'VIP points.';
comment on column derived.final_standings.total_points is 'Total points.';
comment on column derived.final_standings.rank is 'Final rank.';
comment on column derived.final_standings.qualified is 'True when qualified.';
comment on column derived.final_standings.place is 'Prize place.';
comment on column derived.final_standings.prize_cents is 'Leaderboard prize in cents.';
comment on column derived.final_standings.flash_cents is 'Flash prizes in cents.';
comment on column derived.final_standings.revenue_all_cents is 'All unrefunded revenue in cents.';
comment on column derived.final_standings.frozen_at is 'When the standings were frozen.';
comment on column derived.final_standings.frozen_by is 'Exec who froze them.';

create table derived.commissions (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  partner_id uuid not null references core.partners (id) on delete restrict,
  sale_table core.sale_kind,
  sale_id uuid,
  kind derived.commission_kind not null,
  amount_cents bigint not null,
  currency char(3) not null default 'USD',
  status derived.commission_status not null default 'pending',
  approved_by uuid references auth.users (id) on delete set null,
  approved_at timestamptz,
  paid_at timestamptz,
  payout_batch_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint commissions_sale_complete check ((sale_table is null) = (sale_id is null))
);
create index commissions_launch_partner_idx on derived.commissions (launch_id, partner_id);
create index commissions_partner_id_idx on derived.commissions (partner_id);
create index commissions_sale_idx on derived.commissions (sale_table, sale_id);
create index commissions_approved_by_idx on derived.commissions (approved_by);
comment on table derived.commissions is 'Partner earnings. Back end commission stays pending until accounting approves (legacy rule).';
comment on column derived.commissions.partner_id is 'Partner who earned it.';
comment on column derived.commissions.sale_table is 'Sale table, for sale based commission.';
comment on column derived.commissions.sale_id is 'Sale row, for sale based commission.';
comment on column derived.commissions.kind is 'Kind of earning.';
comment on column derived.commissions.amount_cents is 'Amount in cents. Negative for a reversal.';
comment on column derived.commissions.currency is 'Currency code.';
comment on column derived.commissions.status is 'Payout state.';
comment on column derived.commissions.approved_by is 'Who approved it.';
comment on column derived.commissions.approved_at is 'When it was approved.';
comment on column derived.commissions.paid_at is 'When it was paid.';
comment on column derived.commissions.payout_batch_id is 'Payout batch it was paid in.';

create table derived.recompute_state (
  launch_id uuid primary key references config.launches (id) on delete cascade,
  is_dirty boolean not null default true,
  dirty_since timestamptz,
  last_started_at timestamptz,
  last_finished_at timestamptz,
  last_duration_ms integer check (last_duration_ms >= 0),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table derived.recompute_state is 'Whether a launch needs a recompute, and how the last one went.';
comment on column derived.recompute_state.is_dirty is 'True when new data arrived since the last recompute.';
comment on column derived.recompute_state.dirty_since is 'When the launch became dirty.';
comment on column derived.recompute_state.last_started_at is 'Start of the last recompute.';
comment on column derived.recompute_state.last_finished_at is 'End of the last successful recompute.';
comment on column derived.recompute_state.last_duration_ms is 'Length of the last recompute in milliseconds.';
comment on column derived.recompute_state.last_error is 'Error of the last failed recompute.';

-- ads

create table ads.daily_stats (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  stat_date date not null,
  campaign_name text not null,
  campaign_id text,
  adset_name text,
  adset_id text,
  ad_name text,
  ad_id text,
  spend_cents bigint not null default 0 check (spend_cents >= 0),
  impressions bigint not null default 0 check (impressions >= 0),
  link_clicks bigint not null default 0 check (link_clicks >= 0),
  raw_event_id uuid references ingest.raw_events (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index daily_stats_by_ad_id on ads.daily_stats (launch_id, stat_date, ad_id) where ad_id is not null;
create unique index daily_stats_by_names on ads.daily_stats (launch_id, stat_date, campaign_name, coalesce(adset_name, ''), coalesce(ad_name, '')) where ad_id is null;
create index daily_stats_launch_date_idx on ads.daily_stats (launch_id, stat_date);
create index daily_stats_campaign_idx on ads.daily_stats (lower(campaign_name));
create index daily_stats_adset_idx on ads.daily_stats (lower(adset_name));
create index daily_stats_raw_event_id_idx on ads.daily_stats (raw_event_id);
comment on table ads.daily_stats is 'Paid ads numbers per ad per day. Upserted, because Meta numbers change during the day.';
comment on column ads.daily_stats.stat_date is 'Day of the stats.';
comment on column ads.daily_stats.campaign_name is 'Campaign name. Matched to utm_campaign.';
comment on column ads.daily_stats.campaign_id is 'Campaign ID.';
comment on column ads.daily_stats.adset_name is 'Ad set name. Matched to utm_medium.';
comment on column ads.daily_stats.adset_id is 'Ad set ID.';
comment on column ads.daily_stats.ad_name is 'Ad name. Matched to utm_content.';
comment on column ads.daily_stats.ad_id is 'Ad ID.';
comment on column ads.daily_stats.spend_cents is 'Spend in cents.';
comment on column ads.daily_stats.impressions is 'Impressions.';
comment on column ads.daily_stats.link_clicks is 'Link clicks.';
comment on column ads.daily_stats.raw_event_id is 'Latest webhook that updated this row.';

create table ads.previous_vip_buyers (
  id uuid primary key default gen_random_uuid(),
  promo_label text not null,
  purchased_on date not null,
  name text,
  email extensions.citext,
  email_key text generated always as (nullif(core.email_key(email::text), '')) stored,
  phone text,
  phone_key text generated always as (nullif(core.phone_key(phone), '')) stored,
  raw_event_id uuid references ingest.raw_events (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index previous_vip_buyers_email_key_idx on ads.previous_vip_buyers (email_key);
create index previous_vip_buyers_phone_key_idx on ads.previous_vip_buyers (phone_key);
create index previous_vip_buyers_raw_event_id_idx on ads.previous_vip_buyers (raw_event_id);
comment on table ads.previous_vip_buyers is 'VIP buyers of earlier promos. Shown on the VIP Tickets card. A buyer counts once. Exec only.';
comment on column ads.previous_vip_buyers.promo_label is 'Earlier promo, split by date using config.previous_promos.';
comment on column ads.previous_vip_buyers.purchased_on is 'Purchase date.';
comment on column ads.previous_vip_buyers.name is 'Buyer name.';
comment on column ads.previous_vip_buyers.email is 'Buyer email.';
comment on column ads.previous_vip_buyers.email_key is 'Matching key for the email.';
comment on column ads.previous_vip_buyers.phone is 'Buyer phone.';
comment on column ads.previous_vip_buyers.phone_key is 'Matching key for the phone.';
comment on column ads.previous_vip_buyers.raw_event_id is 'Import event that added the row.';

-- ops

create type ops.job_status as enum ('running', 'succeeded', 'failed', 'skipped');
comment on type ops.job_status is 'State of a job run.';

create type ops.alert_severity as enum ('info', 'warning', 'critical');
comment on type ops.alert_severity is 'How urgent an alert is.';

create type ops.review_kind as enum (
  'unknown_plan', 'unknown_product', 'unmatched_purchase_hint', 'payment_without_contact', 'unmapped_event', 'no_launch'
);
comment on type ops.review_kind is 'Kinds of items an admin needs to look at.';

create table ops.job_runs (
  id uuid primary key default gen_random_uuid(),
  job text not null,
  launch_id uuid references config.launches (id) on delete set null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status ops.job_status not null default 'running',
  rows_in integer check (rows_in >= 0),
  rows_out integer check (rows_out >= 0),
  error text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index job_runs_job_started_idx on ops.job_runs (job, started_at desc);
create index job_runs_launch_id_idx on ops.job_runs (launch_id);
comment on table ops.job_runs is 'Every scheduled job run, with timing and counts.';
comment on column ops.job_runs.job is 'Job name, for example recompute.';
comment on column ops.job_runs.started_at is 'Start time.';
comment on column ops.job_runs.finished_at is 'End time.';
comment on column ops.job_runs.status is 'Run state.';
comment on column ops.job_runs.rows_in is 'Rows read.';
comment on column ops.job_runs.rows_out is 'Rows written.';
comment on column ops.job_runs.error is 'Error message when the run failed.';
comment on column ops.job_runs.meta is 'Extra run details, for example CPU time.';

create table ops.alerts (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  severity ops.alert_severity not null default 'warning',
  message text not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  count integer not null default 1 check (count > 0),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index alerts_one_open_per_kind on ops.alerts (kind) where resolved_at is null;
create index alerts_resolved_by_idx on ops.alerts (resolved_by);
comment on table ops.alerts is 'Problems for an admin. One open alert per kind; repeats raise the count. Shown in the admin area.';
comment on column ops.alerts.kind is 'Alert kind, for example source_silence_ghl.';
comment on column ops.alerts.severity is 'How urgent.';
comment on column ops.alerts.message is 'Plain English message.';
comment on column ops.alerts.first_seen_at is 'First time seen.';
comment on column ops.alerts.last_seen_at is 'Latest time seen.';
comment on column ops.alerts.count is 'How many times seen while open.';
comment on column ops.alerts.resolved_at is 'When resolved.';
comment on column ops.alerts.resolved_by is 'Who resolved it.';

create table ops.review_queue (
  id uuid primary key default gen_random_uuid(),
  kind ops.review_kind not null,
  launch_id uuid references config.launches (id) on delete set null,
  ref_table text not null,
  ref_id uuid not null,
  details jsonb not null default '{}'::jsonb,
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null,
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index review_queue_one_open on ops.review_queue (kind, ref_table, ref_id) where resolved_at is null;
create index review_queue_launch_id_idx on ops.review_queue (launch_id);
create index review_queue_resolved_by_idx on ops.review_queue (resolved_by);
comment on table ops.review_queue is 'Items that need a human decision, such as an unknown plan or a payment with no contact.';
comment on column ops.review_queue.kind is 'What needs review.';
comment on column ops.review_queue.ref_table is 'Table of the row in question.';
comment on column ops.review_queue.ref_id is 'ID of the row in question.';
comment on column ops.review_queue.details is 'Details for the reviewer, personal data removed.';
comment on column ops.review_queue.resolved_at is 'When resolved.';
comment on column ops.review_queue.resolved_by is 'Who resolved it.';
comment on column ops.review_queue.resolution_note is 'What was done.';
