-- Logged in users and anonymous visitors cannot read or write any table directly.
-- The web app must go through api functions (Phase 4).
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

set local role authenticated;
select throws_ok($$ select * from core.contacts limit 1 $$, '42501', null, 'authenticated cannot read contacts');
select throws_ok($$ select * from core.fe_sales limit 1 $$, '42501', null, 'authenticated cannot read sales');
select throws_ok($$ select * from ingest.raw_events limit 1 $$, '42501', null, 'authenticated cannot read raw events');
select throws_ok($$ insert into app.audit_log (action, entity) values ('x', 'y') $$, '42501', null, 'authenticated cannot write the audit log');
reset role;

set local role anon;
select throws_ok($$ select * from config.launches limit 1 $$, '42501', null, 'anon cannot read launches');
select throws_ok($$ select * from app.users limit 1 $$, '42501', null, 'anon cannot read users');
select throws_ok($$ select core.email_key('a@b.c') $$, '42501', null, 'anon cannot run internal functions');
reset role;

set local role service_role;
select lives_ok($$ select count(*) from core.contacts $$, 'the service role (server only) can read');
reset role;

select * from finish();
rollback;
