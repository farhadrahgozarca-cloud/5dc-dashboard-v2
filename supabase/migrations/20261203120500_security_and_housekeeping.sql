-- Security and housekeeping for every table in our schemas. ops.apply_table_conventions() is safe to run
-- many times. Every later migration that adds a table ends by calling it. A test checks it was not forgotten.
-- 1. Row level security on, with no policies: anon and authenticated users are denied by default.
--    The service role (server code only) bypasses row level security.
-- 2. No table grants for anon or authenticated. The web app reads only through api functions.
-- 3. updated_at kept current by a trigger.
-- 4. Plain English comments on the standard columns every table shares.

create or replace function ops.apply_table_conventions()
returns void
language plpgsql
set search_path = ''
as $$
declare
  r record;
  standard constant jsonb := jsonb_build_object(
    'id', 'Unique row ID.',
    'created_at', 'When the row was created.',
    'updated_at', 'When the row was last changed. Kept current by a trigger.',
    'deleted_at', 'When the row was soft deleted. Empty while active.',
    'launch_id', 'The launch this row belongs to.',
    'raw_event_id', 'The raw webhook this row came from, for tracing back to the original event.',
    'contact_id', 'The contact this row belongs to.',
    'currency', 'Currency code. USD by default.'
  );
begin
  -- Internal functions are for the server only. Per schema default privileges cannot remove the
  -- database wide EXECUTE grant to PUBLIC, and this project is shared, so revoke explicitly here.
  execute 'revoke execute on all functions in schema ingest, config, core, derived, ads, app, ops from public, anon, authenticated';
  execute 'grant execute on all functions in schema ingest, config, core, derived, ads, app, ops to service_role';

  -- 1 and 2: row level security and grants.
  for r in
    select n.nspname as schema_name, c.relname as table_name, c.relkind
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('ingest', 'config', 'core', 'derived', 'ads', 'app', 'ops')
      and c.relkind in ('r', 'p', 'v')
  loop
    if r.relkind in ('r', 'p') then
      execute pg_catalog.format('alter table %I.%I enable row level security', r.schema_name, r.table_name);
    end if;
    execute pg_catalog.format('revoke all on %I.%I from public, anon, authenticated', r.schema_name, r.table_name);
    execute pg_catalog.format('grant all on %I.%I to service_role', r.schema_name, r.table_name);
  end loop;

  -- 3: updated_at triggers, added only where missing.
  for r in
    select n.nspname as schema_name, c.relname as table_name
    from pg_catalog.pg_attribute a
    join pg_catalog.pg_class c on c.oid = a.attrelid
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('ingest', 'config', 'core', 'derived', 'ads', 'app', 'ops')
      and c.relkind in ('r', 'p')
      and a.attname = 'updated_at'
      and not a.attisdropped
      and not exists (
        select 1 from pg_catalog.pg_trigger t
        where t.tgrelid = c.oid and t.tgname = 'touch_updated_at'
      )
  loop
    execute pg_catalog.format(
      'create trigger touch_updated_at before update on %I.%I for each row execute function ops.touch_updated_at()',
      r.schema_name, r.table_name
    );
  end loop;

  -- 4: standard column comments, added only where missing.
  for r in
    select n.nspname as schema_name, c.relname as table_name, a.attname as column_name
    from pg_catalog.pg_attribute a
    join pg_catalog.pg_class c on c.oid = a.attrelid
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('ingest', 'config', 'core', 'derived', 'ads', 'app', 'ops')
      and c.relkind in ('r', 'p', 'v')
      and a.attnum > 0
      and not a.attisdropped
      and pg_catalog.col_description(c.oid, a.attnum) is null
      and standard ? a.attname
  loop
    execute pg_catalog.format(
      'comment on column %I.%I.%I is %L', r.schema_name, r.table_name, r.column_name, standard ->> r.column_name
    );
  end loop;
end;
$$;
comment on function ops.apply_table_conventions() is 'Applies row level security, grants, updated_at triggers and standard column comments to every table in our schemas. Safe to run many times.';
revoke execute on function ops.apply_table_conventions() from public, anon, authenticated;

select ops.apply_table_conventions();

-- The view's other columns mirror the front end sale table.
do $$
declare
  r record;
begin
  for r in
    select a.attname as column_name, pg_catalog.col_description('core.fe_sales'::regclass, s.attnum) as description
    from pg_catalog.pg_attribute a
    join pg_catalog.pg_attribute s on s.attrelid = 'core.fe_sales'::regclass and s.attname = a.attname
    where a.attrelid = 'core.all_purchases'::regclass
      and a.attnum > 0
      and pg_catalog.col_description('core.all_purchases'::regclass, a.attnum) is null
  loop
    execute format('comment on column core.all_purchases.%I is %L', r.column_name, r.description);
  end loop;
end
$$;
