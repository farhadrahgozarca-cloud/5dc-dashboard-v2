-- Database wide rules from the design. Each test lists the offenders, so a failure says exactly what to fix.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

create temp table our_schemas (name text) on commit drop;
insert into our_schemas values ('ingest'), ('config'), ('core'), ('derived'), ('ads'), ('app'), ('ops');

select is_empty(
  $$ select n.nspname || '.' || c.relname
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in (select name from our_schemas) and c.relkind in ('r', 'p') and not c.relrowsecurity $$,
  'row level security is on for every table'
);

select is_empty(
  $$ select n.nspname || '.' || c.relname
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in (select name from our_schemas) and c.relkind in ('r', 'p', 'v')
       and obj_description(c.oid, 'pg_class') is null $$,
  'every table and view has a comment'
);

select is_empty(
  $$ select n.nspname || '.' || c.relname || '.' || a.attname
     from pg_attribute a
     join pg_class c on c.oid = a.attrelid
     join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in (select name from our_schemas) and c.relkind in ('r', 'p', 'v')
       and a.attnum > 0 and not a.attisdropped and col_description(c.oid, a.attnum) is null $$,
  'every column has a comment'
);

select is_empty(
  $$ select con.conrelid::regclass::text || ' ' || con.conname
     from pg_constraint con
     join pg_namespace n on n.oid = con.connamespace
     where con.contype = 'f' and n.nspname in (select name from our_schemas)
       and not exists (
         select 1 from pg_index i
         where i.indrelid = con.conrelid and i.indpred is null
           and (select array_agg(i.indkey[k] order by k) from generate_series(0, cardinality(con.conkey) - 1) k)
               operator(pg_catalog.@>) con.conkey
           and (select array_agg(i.indkey[k] order by k) from generate_series(0, cardinality(con.conkey) - 1) k)
               operator(pg_catalog.<@) con.conkey
       ) $$,
  'every foreign key has an index that starts with its columns'
);

select is_empty(
  $$ select p.oid::regprocedure::text
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in (select name from our_schemas union all select 'api')
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%') $$,
  'every function sets its search_path'
);

select is_empty(
  $$ select grantee || ' ' || privilege_type || ' ' || table_schema || '.' || table_name
     from information_schema.role_table_grants
     where table_schema in (select name from our_schemas) and grantee in ('anon', 'authenticated', 'PUBLIC') $$,
  'anon and authenticated have no table privileges'
);

select is_empty(
  $$ select n.nspname || '.' || c.relname
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
     join pg_attribute a on a.attrelid = c.oid and a.attname = 'updated_at' and not a.attisdropped
     where n.nspname in (select name from our_schemas) and c.relkind in ('r', 'p')
       and not exists (select 1 from pg_trigger t where t.tgrelid = c.oid and t.tgname = 'touch_updated_at') $$,
  'every table with updated_at has the touch trigger'
);

select is_empty(
  $$ select n.nspname || '.' || c.relname
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in (select name from our_schemas) and c.relkind in ('r', 'p') and c.relname <> 'audit_log'
       and not exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'created_at' and not a.attisdropped) $$,
  'every table has created_at (the audit log uses at)'
);

select is_empty(
  $$ select n.nspname || '.' || c.relname || '.' || a.attname
     from pg_attribute a
     join pg_class c on c.oid = a.attrelid
     join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in (select name from our_schemas) and c.relkind in ('r', 'p')
       and a.attnum > 0 and not a.attisdropped
       and a.atttypid in ('real'::regtype, 'double precision'::regtype, 'money'::regtype) $$,
  'no float or money columns (money is stored as bigint cents)'
);

select is_empty(
  $$ select n.nspname || '.' || p.proname
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in (select name from our_schemas)
       and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')) $$,
  'anon and authenticated cannot run internal functions'
);

select * from finish();
rollback;
