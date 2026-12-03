-- core: clean business records. Process-events writes them from raw events. Every row can be
-- traced back to the webhook it came from through raw_event_id.

create type core.identity_kind as enum ('email', 'phone', 'ghl_id', 'whop_user_id');
comment on type core.identity_kind is 'Kinds of identifiers a contact can have.';

create type core.partner_group_type as enum ('affiliate', 'internal', 'paid');
comment on type core.partner_group_type is 'Partner List group: affiliate partner, Peter''s internal list, or Paid Media.';

create type core.sale_status as enum ('succeeded', 'refunded', 'partially_refunded', 'disputed');
comment on type core.sale_status is 'State of a Whop payment.';

create type core.sale_classification as enum ('known', 'unknown');
comment on type core.sale_classification is 'known when the product and plan are set up in config, unknown otherwise (sent to the review queue).';

create type core.sale_kind as enum ('fe_sales', 'be_deposits', 'be_balance_payments');
comment on type core.sale_kind is 'Which sale table a payment lives in.';

create type core.refund_match_method as enum ('whop_payment_id', 'legacy_heuristic');
comment on type core.refund_match_method is 'How a refund was tied to its sale: exactly by Whop payment ID, or by the legacy rules for imported rows.';

-- Contacts and partners

create table core.contacts (
  id uuid primary key default gen_random_uuid(),
  ghl_contact_id text unique,
  whop_user_id text,
  email extensions.citext,
  email_key text generated always as (nullif(core.email_key(email::text), '')) stored,
  name text,
  name_key text generated always as (nullif(core.name_key(name), '')) stored,
  phone text,
  phone_key text generated always as (nullif(core.phone_key(phone), '')) stored,
  ghl_created_at timestamptz,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  is_test boolean not null default false,
  raw_event_id uuid references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contacts_has_key check (ghl_contact_id is not null or email is not null)
);
create index contacts_whop_user_id_idx on core.contacts (whop_user_id);
create index contacts_email_key_idx on core.contacts (email_key);
create index contacts_phone_key_idx on core.contacts (phone_key);
create index contacts_name_key_idx on core.contacts (name_key);
create index contacts_email_lower_idx on core.contacts (lower(email::text));
create index contacts_name_trgm_idx on core.contacts using gin (name extensions.gin_trgm_ops);
create index contacts_email_trgm_idx on core.contacts using gin ((email::text) extensions.gin_trgm_ops);
create index contacts_raw_event_id_idx on core.contacts (raw_event_id);
comment on table core.contacts is 'People. Keyed by GHL contact ID, else by email (legacy rule). Name, email and phone hold the latest non empty values. Personal data: Exec only.';
comment on column core.contacts.ghl_contact_id is 'GHL contact ID (the legacy Lead ID).';
comment on column core.contacts.whop_user_id is 'Whop user ID, once a payment links it.';
comment on column core.contacts.email is 'Latest non empty email.';
comment on column core.contacts.email_key is 'Matching key for the email (legacy gmailKey).';
comment on column core.contacts.name is 'Latest non empty full name.';
comment on column core.contacts.name_key is 'Matching key for the name (legacy nameKey).';
comment on column core.contacts.phone is 'Latest non empty phone as received.';
comment on column core.contacts.phone_key is 'Matching key for the phone (legacy normPhone). Empty under 7 digits.';
comment on column core.contacts.ghl_created_at is 'When GHL created the contact.';
comment on column core.contacts.first_seen_at is 'First event time for this contact.';
comment on column core.contacts.last_seen_at is 'Latest event time for this contact.';
comment on column core.contacts.is_test is 'True for test contacts. Excluded everywhere.';

create table core.contact_identities (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references core.contacts (id) on delete cascade,
  kind core.identity_kind not null,
  value text not null,
  first_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (contact_id, kind, value)
);
create index contact_identities_kind_value_idx on core.contact_identities (kind, value);
comment on table core.contact_identities is 'Every email, phone and ID a contact ever used. Two GHL contacts may share an email, so a value can belong to more than one contact.';
comment on column core.contact_identities.kind is 'Kind of identifier.';
comment on column core.contact_identities.value is 'The identifier, stored as its matching key for emails and phones.';
comment on column core.contact_identities.first_seen_at is 'When this identifier was first seen on the contact.';

create table core.partners (
  id uuid primary key default gen_random_uuid(),
  code extensions.citext not null unique,
  first_name text,
  last_name text,
  display_name text,
  email extensions.citext,
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table core.partners is 'Partners across launches, keyed by partner code (case insensitive).';
comment on column core.partners.code is 'Partner code, for example spells_5dc_w. The am_id GHL sends.';
comment on column core.partners.first_name is 'Contact first name from the Partner List.';
comment on column core.partners.last_name is 'Contact last name from the Partner List.';
comment on column core.partners.display_name is 'Business or display name.';
comment on column core.partners.email is 'Partner contact email. Exec only.';
comment on column core.partners.is_test is 'True for test partners (code starts with far-test). Excluded everywhere.';

create table core.launch_partners (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  partner_id uuid not null references core.partners (id) on delete restrict,
  group_type core.partner_group_type not null,
  sort_order integer not null default 0,
  commission_type text,
  fe_pct numeric(6, 3) check (fe_pct between 0 and 100),
  be_pct numeric(6, 3) check (be_pct between 0 and 100),
  fe_raw text,
  be_raw text,
  epl_rate_cents bigint check (epl_rate_cents >= 0),
  promo_link text,
  replay_link text,
  jv_kit_link text,
  on_leaderboard boolean not null default false,
  raw_event_id uuid references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (launch_id, partner_id)
);
create index launch_partners_partner_id_idx on core.launch_partners (partner_id);
create index launch_partners_raw_event_id_idx on core.launch_partners (raw_event_id);
comment on table core.launch_partners is 'A partner''s terms, links and group for one launch. Rows from the Partner List.';
comment on column core.launch_partners.partner_id is 'The partner.';
comment on column core.launch_partners.group_type is 'Affiliate, internal or paid.';
comment on column core.launch_partners.sort_order is 'Row number in the legacy Partner List sheet. Affiliates start at row 4.';
comment on column core.launch_partners.commission_type is 'Commission type text as written in the Partner List.';
comment on column core.launch_partners.fe_pct is 'Front end commission percent, read with the legacy pct rule.';
comment on column core.launch_partners.be_pct is 'Back end commission percent, read with the legacy pct rule.';
comment on column core.launch_partners.fe_raw is 'Front end terms as written.';
comment on column core.launch_partners.be_raw is 'Back end terms as written.';
comment on column core.launch_partners.epl_rate_cents is 'Earnings per lead rate in cents, read with the legacy eplRate rule.';
comment on column core.launch_partners.promo_link is 'Partner promo link.';
comment on column core.launch_partners.replay_link is 'Partner replay link.';
comment on column core.launch_partners.jv_kit_link is 'JV kit link.';
comment on column core.launch_partners.on_leaderboard is 'True when the partner is on the leaderboard (legacy column L = yes).';

create table core.partner_groups (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (launch_id, name)
);
comment on table core.partner_groups is 'Partner groups. Each group is one leaderboard entry with combined numbers. Members still see their own stats.';
comment on column core.partner_groups.name is 'Group name, for example SBI Group.';

create table core.partner_group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references core.partner_groups (id) on delete cascade,
  partner_id uuid not null references core.partners (id) on delete restrict,
  display_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_id, partner_id)
);
create index partner_group_members_partner_id_idx on core.partner_group_members (partner_id);
comment on table core.partner_group_members is 'Members of a partner group.';
comment on column core.partner_group_members.group_id is 'The group.';
comment on column core.partner_group_members.partner_id is 'The member partner.';
comment on column core.partner_group_members.display_name is 'Member name shown in the group, for example Spellsology.';

-- Events from GHL

create table core.touchpoints (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  contact_id uuid not null references core.contacts (id) on delete restrict,
  raw_event_id uuid not null unique references ingest.raw_events (id) on delete restrict,
  occurred_at timestamptz not null,
  event_name text not null,
  partner_code_raw text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  first_attr_source text,
  last_attr_source text,
  subid1 text,
  subid2 text,
  subid3 text,
  page text,
  funnel text,
  receipt_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index touchpoints_launch_contact_time_idx on core.touchpoints (launch_id, contact_id, occurred_at);
create index touchpoints_launch_time_idx on core.touchpoints (launch_id, occurred_at);
create index touchpoints_contact_id_idx on core.touchpoints (contact_id);
create index touchpoints_partner_code_idx on core.touchpoints (lower(partner_code_raw));
create index touchpoints_receipt_id_idx on core.touchpoints (receipt_id);
create index touchpoints_utm_campaign_idx on core.touchpoints (utm_campaign);
comment on table core.touchpoints is 'One row per GHL event of any kind. Attribution reads these (the legacy log rows).';
comment on column core.touchpoints.occurred_at is 'When the event happened.';
comment on column core.touchpoints.event_name is 'GHL event name, for example Feeder Webinar Registered.';
comment on column core.touchpoints.partner_code_raw is 'Partner code as sent ({{contact.am_id}}).';
comment on column core.touchpoints.utm_source is 'utm_source as sent.';
comment on column core.touchpoints.utm_medium is 'utm_medium as sent (last attribution source).';
comment on column core.touchpoints.utm_campaign is 'utm_campaign as sent (last attribution source).';
comment on column core.touchpoints.utm_content is 'utm_content as sent.';
comment on column core.touchpoints.first_attr_source is 'GHL first attribution source.';
comment on column core.touchpoints.last_attr_source is 'GHL last attribution source.';
comment on column core.touchpoints.subid1 is 'Partner sub ID 1.';
comment on column core.touchpoints.subid2 is 'Partner sub ID 2.';
comment on column core.touchpoints.subid3 is 'Partner sub ID 3.';
comment on column core.touchpoints.page is 'Page name, when GHL sends it.';
comment on column core.touchpoints.funnel is 'Funnel name, when GHL sends it.';
comment on column core.touchpoints.receipt_id is 'Whop receipt ID on purchase events.';

create table core.optins (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  contact_id uuid not null references core.contacts (id) on delete restrict,
  touchpoint_id uuid unique references core.touchpoints (id) on delete restrict,
  session_short text not null,
  occurred_at timestamptz not null,
  raw_event_id uuid not null unique references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index optins_launch_time_idx on core.optins (launch_id, occurred_at);
create index optins_launch_contact_idx on core.optins (launch_id, contact_id);
create index optins_contact_id_idx on core.optins (contact_id);
comment on table core.optins is 'Feeder webinar registrations (Feeder, Encore 1, Encore 2).';
comment on column core.optins.touchpoint_id is 'The touchpoint this registration came from.';
comment on column core.optins.session_short is 'Session by registration time, using config.launch_sessions.';
comment on column core.optins.occurred_at is 'Registration time.';

-- Purchases. Whop is the source of truth for money. GHL purchase events are hints that add the
-- partner code, UTMs, sub IDs, page and funnel, matched to a payment by receipt ID.

create table core.purchase_hints (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  receipt_id text,
  contact_id uuid not null references core.contacts (id) on delete restrict,
  touchpoint_id uuid references core.touchpoints (id) on delete restrict,
  ghl_event_name text not null,
  amount_cents bigint check (amount_cents >= 0),
  product_name text,
  whop_plan_id text,
  whop_product_id text,
  partner_code_raw text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  subid1 text,
  subid2 text,
  subid3 text,
  page text,
  funnel text,
  occurred_at timestamptz not null,
  matched_payment_table core.sale_kind,
  matched_payment_id uuid,
  matched_at timestamptz,
  raw_event_id uuid not null unique references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint purchase_hints_match_complete check (
    (matched_payment_table is null) = (matched_payment_id is null)
    and (matched_payment_id is null) = (matched_at is null)
  )
);
create index purchase_hints_receipt_id_idx on core.purchase_hints (receipt_id);
create index purchase_hints_unmatched_idx on core.purchase_hints (occurred_at) where matched_at is null;
create index purchase_hints_launch_id_idx on core.purchase_hints (launch_id, occurred_at);
create index purchase_hints_contact_id_idx on core.purchase_hints (contact_id);
create index purchase_hints_touchpoint_id_idx on core.purchase_hints (touchpoint_id);
comment on table core.purchase_hints is 'GHL purchase events. They tie a Whop payment to a GHL contact and its partner data. Unmatched after 2 hours raises an alert.';
comment on column core.purchase_hints.receipt_id is 'Whop receipt ID (the Whop payment ID).';
comment on column core.purchase_hints.touchpoint_id is 'The touchpoint row for the same GHL event.';
comment on column core.purchase_hints.ghl_event_name is 'GHL event name, for example "5-Day Challenge - Backend Sale - Master".';
comment on column core.purchase_hints.amount_cents is 'Amount GHL reported, in cents. Whop''s amount wins.';
comment on column core.purchase_hints.product_name is 'Product name GHL reported.';
comment on column core.purchase_hints.whop_plan_id is 'Plan ID GHL reported, trimmed.';
comment on column core.purchase_hints.whop_product_id is 'Product ID GHL reported, trimmed.';
comment on column core.purchase_hints.partner_code_raw is 'Partner code as sent.';
comment on column core.purchase_hints.utm_source is 'utm_source as sent.';
comment on column core.purchase_hints.utm_medium is 'utm_medium as sent.';
comment on column core.purchase_hints.utm_campaign is 'utm_campaign as sent.';
comment on column core.purchase_hints.utm_content is 'utm_content as sent.';
comment on column core.purchase_hints.subid1 is 'Sub ID 1.';
comment on column core.purchase_hints.subid2 is 'Sub ID 2.';
comment on column core.purchase_hints.subid3 is 'Sub ID 3.';
comment on column core.purchase_hints.page is 'Page name, when sent.';
comment on column core.purchase_hints.funnel is 'Funnel name, when sent.';
comment on column core.purchase_hints.occurred_at is 'When GHL logged the purchase.';
comment on column core.purchase_hints.matched_payment_table is 'Sale table of the matched Whop payment.';
comment on column core.purchase_hints.matched_payment_id is 'ID of the matched Whop payment row.';
comment on column core.purchase_hints.matched_at is 'When the match was made.';

-- The three sale tables share their columns. Each is written out in full so it reads plainly.

create table core.fe_sales (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  contact_id uuid references core.contacts (id) on delete restrict,
  whop_payment_id text not null unique,
  whop_user_id text,
  whop_product_id text,
  whop_plan_id text,
  product_id uuid references config.products (id) on delete restrict,
  plan_id uuid references config.plans (id) on delete restrict,
  amount_cents bigint not null check (amount_cents >= 0),
  currency char(3) not null default 'USD',
  occurred_at timestamptz not null,
  status core.sale_status not null default 'succeeded',
  classification core.sale_classification not null default 'known',
  buyer_email extensions.citext,
  buyer_email_key text generated always as (nullif(core.email_key(buyer_email::text), '')) stored,
  buyer_name text,
  buyer_phone text,
  ghl_hint_id uuid references core.purchase_hints (id) on delete set null,
  raw_event_id uuid not null references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index fe_sales_launch_time_idx on core.fe_sales (launch_id, occurred_at);
create index fe_sales_launch_contact_idx on core.fe_sales (launch_id, contact_id);
create index fe_sales_contact_id_idx on core.fe_sales (contact_id);
create index fe_sales_succeeded_idx on core.fe_sales (launch_id, occurred_at) where status = 'succeeded';
create index fe_sales_product_id_idx on core.fe_sales (product_id);
create index fe_sales_plan_id_idx on core.fe_sales (plan_id);
create index fe_sales_ghl_hint_id_idx on core.fe_sales (ghl_hint_id);
create index fe_sales_raw_event_id_idx on core.fe_sales (raw_event_id);
create index fe_sales_whop_user_id_idx on core.fe_sales (whop_user_id);
create index fe_sales_buyer_email_key_idx on core.fe_sales (buyer_email_key);
comment on table core.fe_sales is 'Every front end Whop payment: VIP ticket, bundle, Bring a Friend, VIP upgrade and General Ticket.';

create table core.be_deposits (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  contact_id uuid references core.contacts (id) on delete restrict,
  whop_payment_id text not null unique,
  whop_user_id text,
  whop_product_id text,
  whop_plan_id text,
  product_id uuid references config.products (id) on delete restrict,
  plan_id uuid references config.plans (id) on delete restrict,
  offer_id uuid references config.offers (id) on delete restrict,
  amount_cents bigint not null check (amount_cents >= 0),
  currency char(3) not null default 'USD',
  occurred_at timestamptz not null,
  status core.sale_status not null default 'succeeded',
  classification core.sale_classification not null default 'known',
  buyer_email extensions.citext,
  buyer_email_key text generated always as (nullif(core.email_key(buyer_email::text), '')) stored,
  buyer_name text,
  buyer_phone text,
  ghl_hint_id uuid references core.purchase_hints (id) on delete set null,
  raw_event_id uuid not null references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index be_deposits_launch_time_idx on core.be_deposits (launch_id, occurred_at);
create index be_deposits_launch_contact_idx on core.be_deposits (launch_id, contact_id);
create index be_deposits_contact_id_idx on core.be_deposits (contact_id);
create index be_deposits_succeeded_idx on core.be_deposits (launch_id, occurred_at) where status = 'succeeded';
create index be_deposits_product_id_idx on core.be_deposits (product_id);
create index be_deposits_plan_id_idx on core.be_deposits (plan_id);
create index be_deposits_offer_id_idx on core.be_deposits (offer_id);
create index be_deposits_ghl_hint_id_idx on core.be_deposits (ghl_hint_id);
create index be_deposits_raw_event_id_idx on core.be_deposits (raw_event_id);
create index be_deposits_whop_user_id_idx on core.be_deposits (whop_user_id);
create index be_deposits_buyer_email_key_idx on core.be_deposits (buyer_email_key);
comment on table core.be_deposits is 'Back end deposits and re-sits: Initiate, Master and Council deposits, QAFC and EMF re-sits.';
comment on column core.be_deposits.offer_id is 'Deposit or re-sit offer, by plan ID, then by product ID when only one offer uses it. Empty means "Re-sit (plan not recognised)".';

create table core.be_balance_payments (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  contact_id uuid references core.contacts (id) on delete restrict,
  whop_payment_id text not null unique,
  whop_user_id text,
  whop_product_id text,
  whop_plan_id text,
  product_id uuid references config.products (id) on delete restrict,
  plan_id uuid references config.plans (id) on delete restrict,
  balance_offer_id uuid references config.balance_offers (id) on delete restrict,
  installment_no integer check (installment_no > 0),
  amount_cents bigint not null check (amount_cents >= 0),
  currency char(3) not null default 'USD',
  occurred_at timestamptz not null,
  status core.sale_status not null default 'succeeded',
  classification core.sale_classification not null default 'known',
  buyer_email extensions.citext,
  buyer_email_key text generated always as (nullif(core.email_key(buyer_email::text), '')) stored,
  buyer_name text,
  buyer_phone text,
  ghl_hint_id uuid references core.purchase_hints (id) on delete set null,
  raw_event_id uuid not null references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index be_balance_payments_launch_time_idx on core.be_balance_payments (launch_id, occurred_at);
create index be_balance_payments_launch_contact_idx on core.be_balance_payments (launch_id, contact_id);
create index be_balance_payments_contact_id_idx on core.be_balance_payments (contact_id);
create index be_balance_payments_succeeded_idx on core.be_balance_payments (launch_id, occurred_at) where status = 'succeeded';
create index be_balance_payments_product_id_idx on core.be_balance_payments (product_id);
create index be_balance_payments_plan_id_idx on core.be_balance_payments (plan_id);
create index be_balance_payments_balance_offer_id_idx on core.be_balance_payments (balance_offer_id);
create index be_balance_payments_ghl_hint_id_idx on core.be_balance_payments (ghl_hint_id);
create index be_balance_payments_raw_event_id_idx on core.be_balance_payments (raw_event_id);
create index be_balance_payments_whop_user_id_idx on core.be_balance_payments (whop_user_id);
create index be_balance_payments_buyer_email_key_idx on core.be_balance_payments (buyer_email_key);
comment on table core.be_balance_payments is 'Balance payments after a deposit. Recognised by GHL event name until balance plan IDs exist.';
comment on column core.be_balance_payments.balance_offer_id is 'Balance offer the payment is for.';
comment on column core.be_balance_payments.installment_no is 'Installment number, when known.';

-- Column comments shared by the three sale tables.
do $$
declare
  t text;
begin
  foreach t in array array['fe_sales', 'be_deposits', 'be_balance_payments'] loop
    execute format('comment on column core.%I.contact_id is %L', t, 'The GHL contact who paid. Set from the purchase hint, else by Whop user ID, email key, then phone key. Empty until matched.');
    execute format('comment on column core.%I.whop_payment_id is %L', t, 'Whop payment ID (the receipt ID). A repeat delivery is the same payment.');
    execute format('comment on column core.%I.whop_user_id is %L', t, 'Whop user ID of the buyer.');
    execute format('comment on column core.%I.whop_product_id is %L', t, 'Whop product ID as sent, kept even when the product is unknown.');
    execute format('comment on column core.%I.whop_plan_id is %L', t, 'Whop plan ID as sent, kept even when the plan is unknown.');
    execute format('comment on column core.%I.product_id is %L', t, 'The configured product, when known.');
    execute format('comment on column core.%I.plan_id is %L', t, 'The configured plan, when known.');
    execute format('comment on column core.%I.amount_cents is %L', t, 'Amount paid in cents.');
    execute format('comment on column core.%I.currency is %L', t, 'Currency code.');
    execute format('comment on column core.%I.occurred_at is %L', t, 'When the payment succeeded.');
    execute format('comment on column core.%I.status is %L', t, 'Payment state.');
    execute format('comment on column core.%I.classification is %L', t, 'known or unknown product and plan.');
    execute format('comment on column core.%I.buyer_email is %L', t, 'Buyer email from Whop. Exec only.');
    execute format('comment on column core.%I.buyer_email_key is %L', t, 'Matching key for the buyer email.');
    execute format('comment on column core.%I.buyer_name is %L', t, 'Buyer name from Whop. Partners see it as "First L." only.');
    execute format('comment on column core.%I.buyer_phone is %L', t, 'Buyer phone from Whop, when sent. Exec only.');
    execute format('comment on column core.%I.ghl_hint_id is %L', t, 'The matching GHL purchase hint.');
  end loop;
end
$$;

create view core.all_purchases
with (security_invoker = true)
as
  select 'fe_sales'::core.sale_kind as kind, s.id, s.launch_id, s.contact_id, s.whop_payment_id, s.product_id,
         s.plan_id, null::uuid as offer_id, null::uuid as balance_offer_id, s.amount_cents, s.currency,
         s.occurred_at, s.status, s.classification
  from core.fe_sales s
  union all
  select 'be_deposits'::core.sale_kind, d.id, d.launch_id, d.contact_id, d.whop_payment_id, d.product_id,
         d.plan_id, d.offer_id, null::uuid, d.amount_cents, d.currency, d.occurred_at, d.status, d.classification
  from core.be_deposits d
  union all
  select 'be_balance_payments'::core.sale_kind, b.id, b.launch_id, b.contact_id, b.whop_payment_id, b.product_id,
         b.plan_id, null::uuid, b.balance_offer_id, b.amount_cents, b.currency, b.occurred_at, b.status, b.classification
  from core.be_balance_payments b;
comment on view core.all_purchases is 'Read only view of all three sale tables, with a kind column.';
comment on column core.all_purchases.kind is 'Which sale table the row comes from.';
comment on column core.all_purchases.offer_id is 'Deposit offer, for deposits only.';
comment on column core.all_purchases.balance_offer_id is 'Balance offer, for balance payments only.';

create table core.refunds (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  contact_id uuid references core.contacts (id) on delete restrict,
  whop_refund_id text unique,
  whop_payment_id text,
  amount_cents bigint not null check (amount_cents >= 0),
  currency char(3) not null default 'USD',
  occurred_at timestamptz not null,
  status text,
  matched_table core.sale_kind,
  matched_sale_id uuid,
  match_method core.refund_match_method,
  is_vip_refund boolean,
  raw_event_id uuid not null unique references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint refunds_match_complete check ((matched_table is null) = (matched_sale_id is null))
);
create index refunds_whop_payment_id_idx on core.refunds (whop_payment_id);
create index refunds_launch_time_idx on core.refunds (launch_id, occurred_at);
create index refunds_contact_id_idx on core.refunds (contact_id);
create index refunds_matched_sale_idx on core.refunds (matched_table, matched_sale_id);
comment on table core.refunds is 'Refunds. A Whop refund names the payment it refunds, so matching is exact. Imported legacy refunds use the legacy rules.';
comment on column core.refunds.whop_refund_id is 'Whop refund ID. Empty for imported legacy refunds.';
comment on column core.refunds.whop_payment_id is 'Whop payment the refund is for.';
comment on column core.refunds.amount_cents is 'Refunded amount in cents.';
comment on column core.refunds.currency is 'Currency code.';
comment on column core.refunds.occurred_at is 'When the refund happened.';
comment on column core.refunds.status is 'Refund status as sent by Whop.';
comment on column core.refunds.matched_table is 'Sale table of the refunded payment.';
comment on column core.refunds.matched_sale_id is 'ID of the refunded payment row. Set by the engine for legacy refunds.';
comment on column core.refunds.match_method is 'How the refund was matched.';
comment on column core.refunds.is_vip_refund is 'Legacy imports only: true when the refund row was a VIP refund. VIP refunds only cancel VIP sales.';

create table core.disputes (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  whop_dispute_id text not null unique,
  whop_payment_id text not null,
  status text not null,
  amount_cents bigint check (amount_cents >= 0),
  opened_at timestamptz,
  closed_at timestamptz,
  raw_event_id uuid not null references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index disputes_whop_payment_id_idx on core.disputes (whop_payment_id);
create index disputes_launch_id_idx on core.disputes (launch_id);
create index disputes_raw_event_id_idx on core.disputes (raw_event_id);
comment on table core.disputes is 'Chargebacks from Whop. Shown as a flag on the payment.';
comment on column core.disputes.whop_dispute_id is 'Whop dispute ID.';
comment on column core.disputes.whop_payment_id is 'Disputed payment.';
comment on column core.disputes.status is 'Dispute status as sent by Whop.';
comment on column core.disputes.amount_cents is 'Disputed amount in cents.';
comment on column core.disputes.opened_at is 'When the dispute opened.';
comment on column core.disputes.closed_at is 'When the dispute closed.';

create table core.payment_failures (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  whop_payment_id text not null,
  contact_id uuid references core.contacts (id) on delete restrict,
  amount_cents bigint check (amount_cents >= 0),
  failure_message text,
  decline_code text,
  occurred_at timestamptz not null,
  raw_event_id uuid not null unique references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_failures_launch_id_idx on core.payment_failures (launch_id, occurred_at);
create index payment_failures_contact_id_idx on core.payment_failures (contact_id);
create index payment_failures_whop_payment_id_idx on core.payment_failures (whop_payment_id);
comment on table core.payment_failures is 'Failed Whop payments, for follow up. Not counted anywhere.';
comment on column core.payment_failures.whop_payment_id is 'Failed payment ID.';
comment on column core.payment_failures.amount_cents is 'Attempted amount in cents.';
comment on column core.payment_failures.failure_message is 'Failure reason from Whop.';
comment on column core.payment_failures.decline_code is 'Card decline code, when sent.';
comment on column core.payment_failures.occurred_at is 'When the payment failed.';

-- Attendance and other events

create table core.webinar_attendance (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  session_short text not null,
  contact_id uuid references core.contacts (id) on delete restrict,
  ghl_contact_id text,
  email extensions.citext,
  email_key text generated always as (nullif(core.email_key(email::text), '')) stored,
  attended_at timestamptz not null,
  raw_event_id uuid not null unique references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index webinar_attendance_launch_contact_idx on core.webinar_attendance (launch_id, contact_id);
create index webinar_attendance_launch_email_idx on core.webinar_attendance (launch_id, email);
create index webinar_attendance_contact_id_idx on core.webinar_attendance (contact_id);
comment on table core.webinar_attendance is 'Feeder webinar attendees. Matched to contacts by GHL ID, then email. Unmatched attendees keep contact_id empty and count only under All sources.';
comment on column core.webinar_attendance.session_short is 'Which session they attended.';
comment on column core.webinar_attendance.ghl_contact_id is 'GHL contact ID as sent.';
comment on column core.webinar_attendance.email is 'Email as sent. Exec only.';
comment on column core.webinar_attendance.email_key is 'Matching key for the email.';
comment on column core.webinar_attendance.attended_at is 'Attendance time. Date filters use this.';

create table core.challenge_attendance (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  day_label text not null,
  day_number integer not null default 999,
  contact_id uuid references core.contacts (id) on delete restrict,
  ghl_contact_id text,
  email extensions.citext,
  email_key text generated always as (nullif(core.email_key(email::text), '')) stored,
  attended_at timestamptz not null,
  raw_event_id uuid not null unique references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index challenge_attendance_launch_contact_idx on core.challenge_attendance (launch_id, contact_id);
create index challenge_attendance_launch_email_idx on core.challenge_attendance (launch_id, email);
create index challenge_attendance_contact_id_idx on core.challenge_attendance (contact_id);
comment on table core.challenge_attendance is '5-Day Challenge attendance, one row per contact per day.';
comment on column core.challenge_attendance.day_label is 'Day name as sent, for example "5-Day Challenge Attended - Day 1".';
comment on column core.challenge_attendance.day_number is 'Day number. 999 when the label has no number, for example Bonus Day.';
comment on column core.challenge_attendance.ghl_contact_id is 'GHL contact ID as sent.';
comment on column core.challenge_attendance.email is 'Email as sent. Exec only.';
comment on column core.challenge_attendance.email_key is 'Matching key for the email.';
comment on column core.challenge_attendance.attended_at is 'Attendance time.';

create table core.breakout_attendance (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  name text not null,
  name_key text generated always as (nullif(core.name_key(name), '')) stored,
  email extensions.citext,
  attended_at timestamptz not null,
  raw_event_id uuid not null unique references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index breakout_attendance_launch_name_idx on core.breakout_attendance (launch_id, name_key);
comment on table core.breakout_attendance is 'Breakout Session attendees. Counted by unique name, never matched to contacts. Exec only.';
comment on column core.breakout_attendance.name is 'Name as sent.';
comment on column core.breakout_attendance.name_key is 'Matching key for the name.';
comment on column core.breakout_attendance.email is 'Email as sent. Exec only.';
comment on column core.breakout_attendance.attended_at is 'Attendance time.';

create table core.soft_apps (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references config.launches (id) on delete restrict,
  contact_id uuid references core.contacts (id) on delete restrict,
  submitted_at timestamptz not null,
  answers jsonb not null default '{}'::jsonb,
  raw_event_id uuid not null unique references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index soft_apps_launch_contact_idx on core.soft_apps (launch_id, contact_id);
create index soft_apps_contact_id_idx on core.soft_apps (contact_id);
comment on table core.soft_apps is 'Soft application form submissions. Attribution rule 13 reads these.';
comment on column core.soft_apps.submitted_at is 'When the form was submitted.';
comment on column core.soft_apps.answers is 'Form answers as sent.';

create table core.generic_events (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid references config.launches (id) on delete restrict,
  contact_id uuid references core.contacts (id) on delete restrict,
  source ingest.source_name not null,
  event_name text not null,
  occurred_at timestamptz not null,
  data jsonb not null default '{}'::jsonb,
  raw_event_id uuid not null unique references ingest.raw_events (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index generic_events_launch_name_idx on core.generic_events (launch_id, event_name);
create index generic_events_contact_id_idx on core.generic_events (contact_id);
comment on table core.generic_events is 'Events with no specific table. They show up on an "Other events" card automatically (legacy behaviour).';
comment on column core.generic_events.source is 'Source of the event.';
comment on column core.generic_events.event_name is 'Event name as sent.';
comment on column core.generic_events.occurred_at is 'When the event happened.';
comment on column core.generic_events.data is 'Event fields as sent, personal data removed.';
