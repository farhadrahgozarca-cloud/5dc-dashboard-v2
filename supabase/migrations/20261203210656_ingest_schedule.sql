-- Runs the processor every 10 seconds, but only calls the Edge Function when there is due work, so an
-- idle system costs no function calls. Retries need no separate job: claim_events picks up failed events
-- once their backoff has passed, and events whose processor run died once the hold expires.
--
-- Needs two Vault secrets, created once per project (never in Git):
--   5dc_project_url  the project URL, for example https://<ref>.supabase.co
--   5dc_cron_secret  random text the process-events function checks in the x-cron-secret header

create or replace function ops.processor_secret()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select d.decrypted_secret from vault.decrypted_secrets d where d.name = '5dc_cron_secret' and d.decrypted_secret <> '' limit 1;
$$;
comment on function ops.processor_secret() is 'The secret the process-events function expects from the scheduler.';

create or replace function ops.kick_processor()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  if not exists (
    select 1
    from ingest.raw_events r
    join ingest.sources s on s.name = r.source and s.is_processing_enabled
    where (r.status in ('received', 'failed') and coalesce(r.next_attempt_at, r.received_at) <= pg_catalog.now())
       or (r.status = 'processing' and r.locked_until < pg_catalog.now())
  ) then
    return;
  end if;

  select d.decrypted_secret into v_url from vault.decrypted_secrets d where d.name = '5dc_project_url';
  v_secret := ops.processor_secret();
  if v_url is null or v_secret is null then
    perform ops.raise_alert('processor_not_configured', 'warning',
      'Events are waiting but the Vault secrets 5dc_project_url or 5dc_cron_secret are missing.');
    return;
  end if;

  perform net.http_post(
    url := pg_catalog.rtrim(v_url, '/') || '/functions/v1/process-events',
    headers := pg_catalog.jsonb_build_object('content-type', 'application/json', 'x-cron-secret', v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
end;
$$;
comment on function ops.kick_processor() is 'Called by pg_cron every 10 seconds. Calls the process-events Edge Function only when events are due.';

select ops.apply_table_conventions();

-- pg_cron and pg_net exist on Supabase but not in the local test database (PGlite), so this part only runs
-- where they are available. The job name is prefixed so it never clashes with jobs we did not create.
do $$
begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron')
     and exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net with schema extensions;
    create extension if not exists pg_cron with schema pg_catalog;
    perform cron.schedule('5dc-process-events', '10 seconds', 'select ops.kick_processor()');
  end if;
end
$$;
