-- The 5DC November 2026 config matches the legacy PS_CONFIG.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

create temp table l on commit drop as select id from config.launches where slug = '5dc-nov-2026';

select is((select count(*)::int from config.launches where is_current), 1, 'exactly one current launch');
select is((select ghl_launch_label from config.launches where id = (select id from l)), '5DC November 2026', 'GHL launch label');
select is((select promo_starts_at from config.launches where id = (select id from l)), '2026-11-02 00:00:00+00'::timestamptz, 'promo starts Nov 2, 00:00 UK');
select is((select board_closes_at from config.launches where id = (select id from l)), '2026-11-16 16:00:00+00'::timestamptz, 'board closes Nov 16, 16:00 UK');
select is((select qualify_tickets from config.launches where id = (select id from l)), 25, 'qualify at 25 tickets');
select is((select points_per_vip_ticket from config.launches where id = (select id from l)), 30, '30 points per VIP ticket');

select results_eq(
  $$ select multiplier::int, starts_at, ends_at from config.multiplier_windows
     where launch_id = (select id from l) order by starts_at $$,
  $$ values (1, '2026-11-02 00:00Z'::timestamptz, '2026-11-09 00:00Z'::timestamptz),
            (2, '2026-11-09 00:00Z'::timestamptz, '2026-11-13 00:00Z'::timestamptz),
            (3, '2026-11-13 00:00Z'::timestamptz, '2026-11-15 00:00Z'::timestamptz),
            (5, '2026-11-15 00:00Z'::timestamptz, '2026-11-16 16:00Z'::timestamptz) $$,
  'multiplier windows x1, x2, x3, x5'
);

select results_eq(
  $$ select short, registered_before from config.launch_sessions where launch_id = (select id from l) order by sort_order $$,
  $$ values ('Feeder'::text, '2026-11-11 17:00Z'::timestamptz), ('Encore 1', '2026-11-12 17:00Z'), ('Encore 2', null) $$,
  'sessions split at Nov 11 and Nov 12, 17:00 UK'
);

select results_eq(
  $$ select amount_cents from config.prizes where launch_id = (select id from l) order by place $$,
  $$ values (600000::bigint), (400000), (250000), (160000), (140000), (120000), (100000), (90000), (70000), (70000) $$,
  'ten leaderboard prizes'
);

select results_eq(
  $$ select r.code, t.target, t.slots, t.amount_cents from config.flash_tiers t join config.flash_rounds r on r.id = t.round_id
     where r.launch_id = (select id from l) order by r.code, t.target $$,
  $$ values ('r1'::text, 250, 10, 10000::bigint), ('r1', 500, 4, 25000), ('r2', 75, 8, 10000), ('r2', 150, 2, 35000) $$,
  'flash tiers'
);

select set_eq(
  $$ select whop_product_id from config.products where is_vip $$,
  array['prod_m6GsbVIqmVq6c', 'prod_e6HR8Phg4ARrS'],
  'VIP products match legacy vipProductIds'
);
select set_eq(
  $$ select whop_product_id from config.products where is_front_end $$,
  array['prod_m6GsbVIqmVq6c', 'prod_e6HR8Phg4ARrS', 'prod_vyRvRaVu1tQVa', 'prod_dvZPSUXj3ZkUX'],
  'front end products match legacy frontEndProductIds'
);
select set_eq(
  $$ select whop_product_id from config.products where is_back_end $$,
  array['prod_tANzGiWNWLc6D', 'prod_xdMApHFQfTWT3', 'prod_bNepcuD5jlpaj', 'prod_iEJCBdJJP58kP'],
  'back end products match legacy backEndProductIds'
);
select set_eq(
  $$ select whop_plan_id from config.plans where is_paid_media_plan $$,
  array['plan_GQeZEMNjCEsuy', 'plan_N7SAl3mBic89j'],
  'paid media plans match legacy paidPlanIds'
);
select is((select count(*)::int from config.plans), 15, 'all 15 plans from the Whop Products tab');

select results_eq(
  $$ select p.whop_plan_id, o.name from config.plans p join config.offers o on o.id = p.offer_id order by o.sort_order $$,
  $$ values ('plan_8MSvX9PruASFp'::text, 'Initiate Deposit'::text), ('plan_XWvcWwaPoBVws', 'Master Deposit'),
            ('plan_AHqg7uL19rgSL', 'Council Deposit'), ('plan_0OijCtT9RpWKN', 'QAFC Re-sit'), ('plan_xLlTIItw8Gxx3', 'EMF Re-sit') $$,
  'deposit plans match legacy backendOffers'
);
select results_eq(
  $$ select name, package_price_cents, never_credit_partner from config.offers where launch_id = (select id from l) order by sort_order $$,
  $$ values ('Initiate Deposit'::text, 199700::bigint, false), ('Master Deposit', 899700, false),
            ('Council Deposit', 2999700, false), ('QAFC Re-sit', 49700, true), ('EMF Re-sit', 99700, true) $$,
  'package prices and re-sits never credited'
);
select results_eq(
  $$ select name, ghl_event_text, hidden from config.balance_offers where launch_id = (select id from l) order by sort_order $$,
  $$ values ('Initiate'::text, 'Backend Sale - Initiate'::text, false), ('Master', 'Backend Sale - Master', false),
            ('Council', 'Backend Sale - Council', false), ('QAFC Re-sit', 'Backend Sale - QAFC Re-sit', true),
            ('EMF Re-sit', 'Backend Sale - EMF Re-sit', true) $$,
  'balance offers match legacy balanceOffers'
);
select set_eq(
  $$ select coalesce(amount_cents::text, p.whop_plan_id) || '=' || tickets
     from config.ticket_rules t left join config.plans p on p.id = t.plan_id where t.launch_id = (select id from l) $$,
  array['3699=2', 'plan_dKB1eKV0WyQSm=2'],
  'bundle is 2 tickets by the $36.99 legacy amount and by the $37 plan'
);
select set_eq(
  $$ select kind || ':' || value || ':' || match from config.source_rules where launch_id = (select id from l) $$,
  array[
    'internal_code:petersage_5dc_w:exact', 'paid_code:paid_5dc_w:exact', 'paid_utm_source:paid:exact',
    'own_channel:5dc-w-petersage:prefix_dash', 'own_channel:trainer-referral:prefix_dash',
    'own_channel:webinar-offer:prefix_dash', 'own_channel:organic:prefix_dash',
    'own_channel:activecampaign:prefix_dash', 'own_channel:email:prefix_dash', 'own_channel:facebook:prefix_dash',
    'own_channel:usm-breakthrough-call:prefix_dash', 'older_code_regex:^5dc-w-|_5dc_w$:regex'
  ],
  'source rules match legacy codes, channels and older code pattern'
);
select set_eq(
  $$ select kind || ':' || value from config.test_filters $$,
  array['partner_prefix:far-test', 'email_domain:test.com', 'name_regex:\btest\b'],
  'test filters match legacy'
);
select set_eq(
  $$ select g.name || ':' || p.code from core.partner_group_members m
     join core.partner_groups g on g.id = m.group_id join core.partners p on p.id = m.partner_id $$,
  array['SBI Group:spells_5dc_w', 'SBI Group:braintr_5dc_w', 'SBI Group:ignitvi_5dc_w',
        'NA Group:numerd_5dc_w', 'NA Group:astrotv_5dc_w', 'IM Group:inspi_5dc_w', 'IM Group:mindmo_5dc_w'],
  'partner groups match legacy'
);
select is((select count(*)::int from config.faq_items where launch_id = (select id from l)), 9, 'nine FAQ items');
select is_empty(
  $$ select question from config.faq_items where answer like '%All times are Eastern%' $$,
  'FAQ no longer says all times are Eastern Time'
);

select * from finish();
rollback;
