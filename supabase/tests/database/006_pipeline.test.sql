-- The ingestion pipeline: storing, claiming, retrying, dead letters, rate limits, secrets and event matching.
begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

-- Storing raw events
create temp table rec on commit drop as
select * from ingest.record_raw_events(
  'zapier',
  '[{"idempotency_key":"k1","payload":{"event_type":"generic_event","data":{}},"payload_sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","event_type":"generic_event"},
    {"idempotency_key":"k1","payload":{"event_type":"generic_event","data":{}},"payload_sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}]',
  '{"user-agent":"Zapier"}', '203.0.113.5', 'req-1'
);
select is((select count(*)::int from rec), 2, 'one result per element');
select is((select duplicate from rec where idx = 1), true, 'the repeat inside the batch is a duplicate');
select is((select count(*)::int from ingest.raw_events where idempotency_key = 'k1'), 1, 'stored once');
select isnt((select last_received_at from ingest.sources where name = 'zapier'), null, 'source last_received_at is set');
select is((select request_id from ingest.raw_events where idempotency_key = 'k1'), 'req-1', 'request id is kept');
select throws_ok(
  $$ update ingest.raw_events set request_id = 'other' where idempotency_key = 'k1' $$,
  '23514', null, 'request id can never change'
);

-- Claiming: only sources the processor handles, and only due events
select ingest.record_raw_events('ghl', '[{"idempotency_key":"g1","payload":{},"payload_sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}]', '{}', null, 'req-2');
create temp table claimed on commit drop as select * from ingest.claim_events(10, 60);
select is((select count(*)::int from claimed), 1, 'only the Zapier event is claimed (GHL processing is off)');
select is((select status::text from ingest.raw_events where idempotency_key = 'k1'), 'processing', 'claimed event is processing');
select is((select attempts from ingest.raw_events where idempotency_key = 'k1'), 1, 'claim counts an attempt');
select is((select count(*)::int from ingest.claim_events(10, 60)), 0, 'a held event is not claimed twice');
select is((select status::text from ingest.raw_events where idempotency_key = 'g1'), 'received', 'GHL event waits safely in the inbox');

-- Failing with backoff
select is(ingest.fail_event((select id from claimed), 'boom', true)::text, 'failed', 'first failure is retried');
select ok(
  (select next_attempt_at between now() + interval '59 seconds' and now() + interval '61 seconds'
   from ingest.raw_events where idempotency_key = 'k1'),
  'first retry waits 1 minute'
);
select is((select count(*)::int from ingest.claim_events(10, 60)), 0, 'not claimed before the backoff passes');
update ingest.raw_events set attempts = 6, status = 'processing' where idempotency_key = 'k1';
select is(ingest.fail_event((select id from claimed), 'boom again', true)::text, 'dead', 'sixth failure makes it dead');
select is((select count(*)::int from ingest.dead_letters where raw_event_id = (select id from claimed)), 1, 'dead letter written');
select is((select count(*)::int from ops.alerts where kind = 'dead_letters' and resolved_at is null), 1, 'alert raised');

-- Permanent errors skip the retries
select ingest.record_raw_events('zapier', '[{"idempotency_key":"k2","payload":{},"payload_sha256":"cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"}]', '{}', null, 'req-3');
select is(ingest.fail_event((select id from ingest.raw_events where idempotency_key = 'k2'), 'bad data', false)::text, 'dead', 'a permanent error is dead at once');
select is((select count from ops.alerts where kind = 'dead_letters' and resolved_at is null), 2, 'the open alert counts up instead of a second alert');

-- Finishing marks the launch dirty
update derived.recompute_state set is_dirty = false, dirty_since = null;
select ingest.record_raw_events('zapier', '[{"idempotency_key":"k3","payload":{},"payload_sha256":"dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd"}]', '{}', null, 'req-4');
select ingest.finish_event(
  (select id from ingest.raw_events where idempotency_key = 'k3'), 'processed', 'generic_event',
  (select id from config.launches where slug = '5dc-nov-2026'), null
);
select is((select status::text from ingest.raw_events where idempotency_key = 'k3'), 'processed', 'event processed');
select is((select is_dirty from derived.recompute_state), true, 'launch flagged for recompute');
select throws_ok(
  $$ select ingest.finish_event((select id from ingest.raw_events where idempotency_key = 'k3'), 'dead', null, null, null) $$,
  '22023', null, 'finish_event refuses other statuses'
);

-- Rate limit
select ok(ingest.hit_rate_limit('ghl', '198.51.100.7', 2), 'first request allowed');
select ok(ingest.hit_rate_limit('ghl', '198.51.100.7', 2), 'second request allowed');
select ok(not ingest.hit_rate_limit('ghl', '198.51.100.7', 2), 'third request in the same second refused');

-- Secrets from Vault: current and next
insert into vault.decrypted_secrets (name, decrypted_secret) values
  ('5dc_ghl_webhook_secret', 'one'), ('5dc_ghl_webhook_secret_next', 'two'), ('5dc_whop_webhook_secret', '');
select is(ingest.webhook_secrets('ghl'), array['one', 'two'], 'both secrets during a rotation');
select is(ingest.webhook_secrets('whop'), '{}'::text[], 'an empty secret counts as not set');

-- Event matching follows the legacy patterns
select results_eq(
  $$ select ingest.match_event('ghl', e)::text from unnest(array[
       'Feeder Webinar Registered (Encore 1)', '5-Day Challenge - Backend Sale - Master', 'VIP Ticket Sale - Aff',
       'Refund - VIP Ticket', 'Soft App Submitted', 'Something New']) with ordinality as t(e, n) order by n $$,
  $$ values ('optin'::text), ('be_sale_hint'), ('fe_sale_hint'), ('refund_hint'), ('soft_app'), (null) $$,
  'GHL event names map like legacy, unknown names match nothing'
);

select * from finish();
rollback;
