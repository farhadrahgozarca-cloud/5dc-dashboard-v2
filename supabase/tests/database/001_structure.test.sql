-- Every schema, table and view from the design exists.
begin;
create extension if not exists pgtap with schema extensions;
select plan(75);

select has_schema(s) from unnest(array['ingest', 'config', 'core', 'derived', 'ads', 'app', 'ops', 'api']) as s;

select has_table('ingest', t, 'ingest.' || t) from unnest(array[
  'sources', 'raw_events', 'event_map', 'dead_letters'
]) as t;

select has_table('config', t, 'config.' || t) from unnest(array[
  'launches', 'launch_sessions', 'multiplier_windows', 'flash_rounds', 'flash_tiers', 'prizes', 'key_dates',
  'point_rule_texts', 'faq_items', 'products', 'offers', 'balance_offers', 'plans', 'ticket_rules', 'source_rules',
  'test_filters', 'paid_ad_exclusions', 'paid_baselines', 'previous_promos', 'app_settings'
]) as t;

select has_table('core', t, 'core.' || t) from unnest(array[
  'contacts', 'contact_identities', 'partners', 'launch_partners', 'partner_groups', 'partner_group_members',
  'touchpoints', 'optins', 'purchase_hints', 'fe_sales', 'be_deposits', 'be_balance_payments', 'refunds',
  'disputes', 'payment_failures', 'webinar_attendance', 'challenge_attendance', 'breakout_attendance',
  'soft_apps', 'generic_events'
]) as t;

select has_view('core', 'all_purchases', 'core.all_purchases view');

select has_table('derived', t, 'derived.' || t) from unnest(array[
  'contact_attribution', 'attribution_overrides', 'sale_facts', 'contact_facts', 'leaderboard_snapshot',
  'flash_results', 'final_standings', 'commissions', 'recompute_state'
]) as t;

select has_table('ads', t, 'ads.' || t) from unnest(array['daily_stats', 'previous_vip_buyers']) as t;
select has_table('app', t, 'app.' || t) from unnest(array['users', 'audit_log']) as t;
select has_table('ops', t, 'ops.' || t) from unnest(array['job_runs', 'alerts', 'review_queue']) as t;

select has_function('core', 'email_key', array['text'], 'core.email_key exists');
select has_function('core', 'phone_key', array['text'], 'core.phone_key exists');
select has_function('core', 'name_key', array['text'], 'core.name_key exists');
select has_function('ops', 'apply_table_conventions', 'ops.apply_table_conventions exists');

select col_is_unique('ingest', 'raw_events', array['source', 'idempotency_key'], 'raw events are unique per source and idempotency key');
select col_is_unique('core', 'fe_sales', array['whop_payment_id'], 'front end sales are unique per Whop payment');

select * from finish();
rollback;
