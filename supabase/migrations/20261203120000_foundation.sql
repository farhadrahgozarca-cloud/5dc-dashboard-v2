-- Foundation: extensions, our eight schemas, locked down access, and shared helper functions.
-- This project also holds the legacy reporting_log table and reporting-log-webhook function.
-- Nothing here touches the public schema or any object we did not create.

create extension if not exists citext with schema extensions;
create extension if not exists btree_gist with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create schema if not exists ingest;
create schema if not exists config;
create schema if not exists core;
create schema if not exists derived;
create schema if not exists ads;
create schema if not exists app;
create schema if not exists ops;
create schema if not exists api;

comment on schema ingest is 'Raw webhook inbox, sources, event mapping and dead letters. Not exposed to the Data API.';
comment on schema config is 'Launches and every rule that used to live in the legacy PS_CONFIG. Not exposed to the Data API.';
comment on schema core is 'Clean business records: contacts, partners, opt-ins, sales, refunds and attendance. Not exposed to the Data API.';
comment on schema derived is 'Engine output: attribution, sale facts, contact facts and leaderboard snapshots. Written only by the recompute job.';
comment on schema ads is 'Paid ads daily stats and previous VIP buyers. Not exposed to the Data API.';
comment on schema app is 'Dashboard users, roles and the audit log. Not exposed to the Data API.';
comment on schema ops is 'Job runs, alerts, review queue and shared trigger helpers. Not exposed to the Data API.';
comment on schema api is 'Functions only. The single door the web app uses. Each function checks the caller''s role.';

-- Nobody gets anything by default. The service role (server code only) gets full access.
do $$
declare
  s text;
begin
  foreach s in array array['ingest', 'config', 'core', 'derived', 'ads', 'app', 'ops', 'api'] loop
    execute format('revoke all on schema %I from public', s);
    execute format('revoke all on schema %I from anon, authenticated', s);
    execute format('grant usage on schema %I to service_role', s);
    execute format('alter default privileges in schema %I revoke all on tables from public, anon, authenticated', s);
    execute format('alter default privileges in schema %I revoke all on sequences from public, anon, authenticated', s);
    execute format('alter default privileges in schema %I revoke execute on functions from public, anon, authenticated', s);
    execute format('alter default privileges in schema %I grant all on tables to service_role', s);
    execute format('alter default privileges in schema %I grant all on sequences to service_role', s);
    execute format('alter default privileges in schema %I grant execute on functions to service_role', s);
  end loop;
end
$$;

-- Logged in users may reach the api schema. Each api function decides what they may see.
grant usage on schema api to authenticated;

-- Shared trigger: keeps updated_at current on every update.
create or replace function ops.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;
comment on function ops.touch_updated_at() is 'Trigger helper. Sets updated_at to the current time on every update.';

-- Matching keys. These are exact copies of the legacy helpers and of packages/engine/src/normalize.ts.
-- A test compares the SQL and TypeScript versions on the same inputs.

create or replace function core.email_key(e text)
returns text
language plpgsql
immutable
parallel safe
set search_path = ''
as $$
declare
  s text := pg_catalog.lower(pg_catalog.regexp_replace(coalesce(e, ''), '^\s+|\s+$', '', 'g'));
  u text;
  d text;
begin
  if pg_catalog.strpos(s, '@') = 0 then
    return s;
  end if;
  u := pg_catalog.regexp_replace(s, '@[^@]*$', '');
  if u = '' then
    return s;
  end if;
  d := pg_catalog.substring(s, '@([^@]*)$');
  u := pg_catalog.split_part(u, '+', 1);
  if d in ('gmail.com', 'googlemail.com') then
    u := pg_catalog.replace(u, '.', '');
    d := 'gmail.com';
  end if;
  return u || '@' || d;
end;
$$;
comment on function core.email_key(text) is 'Legacy gmailKey. Lower case, +tag removed on every domain, dots removed only for Gmail, googlemail.com becomes gmail.com.';

create or replace function core.phone_key(p text)
returns text
language plpgsql
immutable
parallel safe
set search_path = ''
as $$
declare
  d text := pg_catalog.regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g');
begin
  if pg_catalog.length(d) = 11 and pg_catalog.left(d, 1) = '1' then
    d := pg_catalog.substr(d, 2);
  end if;
  if pg_catalog.length(d) >= 7 then
    return d;
  end if;
  return '';
end;
$$;
comment on function core.phone_key(text) is 'Legacy normPhone. Digits only, a leading 1 dropped from 11 digit numbers, empty when under 7 digits.';

create or replace function core.name_key(n text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select pg_catalog.btrim(
    pg_catalog.regexp_replace(
      pg_catalog.regexp_replace(
        pg_catalog.lower(pg_catalog.regexp_replace(coalesce(n, ''), '^\s+|\s+$', '', 'g')),
        '[.,;:''"()\[\]]', ' ', 'g'),
      '\s+', ' ', 'g'),
    ' ');
$$;
comment on function core.name_key(text) is 'Legacy nameKey. Lower case, punctuation . , ; : quotes ( ) [ ] replaced by spaces, single spaces.';

revoke execute on all functions in schema core, ops from public, anon, authenticated;
