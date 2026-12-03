-- Constraints and triggers do what the design says.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- Matching keys (same cases as packages/engine/src/normalize.test.ts)
select is(core.email_key('J.Smith+5dc@Gmail.com'), 'jsmith@gmail.com', 'email_key strips Gmail dots and tags');
select is(core.email_key('j.smith+x@yahoo.com'), 'j.smith@yahoo.com', 'email_key keeps dots off Gmail, strips tags');
select is(core.email_key('a.b@googlemail.com'), 'ab@gmail.com', 'email_key maps googlemail.com to gmail.com');
select is(core.phone_key('+1 (208) 577-7377'), '2085777377', 'phone_key drops the leading 1 of 11 digits');
select is(core.phone_key('123456'), '', 'phone_key is empty under 7 digits');
select is(core.name_key('  Mary-Jane  O''Brien, Jr. '), 'mary-jane o brien jr', 'name_key removes punctuation and extra spaces');

-- Generated keys on contacts
insert into core.contacts (ghl_contact_id, email, name, phone)
values ('test-ghl-1', 'J.Smith+5dc@Gmail.com', 'John  Smith', '+1 (208) 577-7377');
select results_eq(
  $$ select email_key, name_key, phone_key from core.contacts where ghl_contact_id = 'test-ghl-1' $$,
  $$ values ('jsmith@gmail.com'::text, 'john smith'::text, '2085777377'::text) $$,
  'contacts get generated matching keys'
);
select throws_ok(
  $$ insert into core.contacts (name) values ('No Key') $$,
  '23514', null, 'a contact needs a GHL ID or an email'
);

-- Raw events: idempotent and read only
insert into ingest.raw_events (source, idempotency_key, payload, payload_sha256)
values ('whop', 'pay_123', '{"a":1}', repeat('a', 64));
select throws_ok(
  $$ insert into ingest.raw_events (source, idempotency_key, payload, payload_sha256)
     values ('whop', 'pay_123', '{"a":2}', repeat('b', 64)) $$,
  '23505', null, 'the same event from the same source is stored once'
);
select lives_ok(
  $$ insert into ingest.raw_events (source, idempotency_key, payload, payload_sha256)
     values ('ghl', 'pay_123', '{"a":2}', repeat('b', 64)) $$,
  'the same key from another source is a different event'
);
select lives_ok(
  $$ update ingest.raw_events set status = 'processed', attempts = 1, processed_at = now()
     where source = 'whop' and idempotency_key = 'pay_123' $$,
  'status fields can change'
);
select throws_ok(
  $$ update ingest.raw_events set payload = '{"changed":true}' where source = 'whop' and idempotency_key = 'pay_123' $$,
  '23514', null, 'the stored payload can never change'
);
select throws_ok(
  $$ insert into ingest.raw_events (source, idempotency_key, payload, payload_sha256)
     values ('whop', 'bad_hash', '{}', 'not-a-hash') $$,
  '23514', null, 'payload_sha256 must be 64 hex characters'
);

-- Multiplier windows never overlap within a launch
select throws_ok(
  $$ insert into config.multiplier_windows (launch_id, starts_at, ends_at, multiplier, label)
     select id, '2026-11-10 00:00Z', '2026-11-11 00:00Z', 9, 'overlap' from config.launches where slug = '5dc-nov-2026' $$,
  '23P01', null, 'overlapping multiplier windows are refused'
);
select throws_ok(
  $$ insert into config.multiplier_windows (launch_id, starts_at, ends_at, multiplier, label)
     select id, '2026-12-02 00:00Z', '2026-12-01 00:00Z', 1, 'backwards' from config.launches where slug = '5dc-nov-2026' $$,
  '23514', null, 'a window must end after it starts'
);

-- A plan points to at most one offer
select throws_ok(
  $$ insert into config.plans (whop_plan_id, product_id, offer_id, balance_offer_id)
     select 'plan_Test1', p.id, o.id, b.id
     from config.products p, config.offers o, config.balance_offers b
     where p.whop_product_id = 'prod_xdMApHFQfTWT3' and o.name = 'Initiate Deposit' and b.name = 'Initiate'
     limit 1 $$,
  '23514', null, 'a plan cannot point to a deposit offer and a balance offer'
);

-- Users: partners need a partner, others must not have one
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000001', 'u1@example.invalid');
select throws_ok(
  $$ insert into app.users (user_id, username, role) values ('00000000-0000-0000-0000-000000000001', 'somepartner', 'partner') $$,
  '23514', null, 'a partner user must have a partner'
);
select lives_ok(
  $$ insert into app.users (user_id, username, role) values ('00000000-0000-0000-0000-000000000001', 'exec', 'exec') $$,
  'an exec user has no partner'
);

-- Audit log is append only
insert into app.audit_log (action, entity) values ('test', 'nothing');
select throws_ok(
  $$ update app.audit_log set action = 'changed' $$,
  '42501', null, 'audit log rows cannot be changed'
);

-- updated_at moves on update
create temp table before_touch on commit drop as
  select updated_at from config.app_settings where key = 'home_name';
update config.app_settings set updated_at = '2000-01-01', value = '"Peter 5DC"' where key = 'home_name';
select isnt(
  (select updated_at from config.app_settings where key = 'home_name'),
  '2000-01-01'::timestamptz,
  'updated_at is set by the trigger, not by the caller'
);

select * from finish();
rollback;
