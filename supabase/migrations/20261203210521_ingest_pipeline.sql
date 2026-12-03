-- Ingestion pipeline. Webhook receivers store raw events; the processor claims them, maps them into
-- clean tables and retries failures with backoff. The raw_events table is the work queue: rows are
-- claimed with FOR UPDATE SKIP LOCKED, so two processor runs never take the same event.

-- Processing columns on the raw inbox.
alter table ingest.raw_events
  add column request_id text,
  add column target ingest.event_target,
  add column next_attempt_at timestamptz,
  add column locked_until timestamptz;
comment on column ingest.raw_events.request_id is 'x-request-id of the webhook request that stored this event, for matching log lines.';
comment on column ingest.raw_events.target is 'Clean table the event was mapped into.';
comment on column ingest.raw_events.next_attempt_at is 'Earliest time of the next processing attempt after a failure.';
comment on column ingest.raw_events.locked_until is 'A processor run holds the event until this time. After it passes, another run may take it.';

create index raw_events_due_idx on ingest.raw_events (coalesce(next_attempt_at, received_at))
  where status in ('received', 'failed', 'processing');

-- The guard now also protects request_id. Processing fields stay writable.
create or replace function ingest.guard_raw_event_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.source is distinct from old.source
     or new.source_event_id is distinct from old.source_event_id
     or new.idempotency_key is distinct from old.idempotency_key
     or new.event_type is distinct from old.event_type
     or new.received_at is distinct from old.received_at
     or new.occurred_at is distinct from old.occurred_at
     or new.headers is distinct from old.headers
     or new.payload is distinct from old.payload
     or new.payload_sha256 is distinct from old.payload_sha256
     or new.signature_valid is distinct from old.signature_valid
     or new.request_ip is distinct from old.request_ip
     or new.request_id is distinct from old.request_id
     or new.created_at is distinct from old.created_at then
    raise exception 'ingest.raw_events rows are read only except the processing fields'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

-- Sources: which ones the processor handles yet. A source is switched on only once its mappers are
-- written from real payload samples. Until then its events wait safely in the inbox.
alter table ingest.sources add column is_processing_enabled boolean not null default false;
comment on column ingest.sources.is_processing_enabled is 'True when the processor maps this source''s events. Off until its mappers exist.';
comment on column ingest.sources.secret_name is 'Vault secret name prefix. The receiver accepts <prefix> and <prefix>_next, so a secret can be rotated without downtime.';

update ingest.sources set secret_name = '5dc_' || name::text || '_webhook_secret'
where name in ('ghl', 'whop', 'zapier');
update ingest.sources set is_processing_enabled = true where name = 'zapier';

-- Rate limit counters, one row per source, IP and second.
create table ingest.rate_limits (
  source ingest.source_name not null,
  ip inet not null,
  window_start timestamptz not null,
  hits integer not null default 1 check (hits > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (source, ip, window_start)
);
create index rate_limits_window_start_idx on ingest.rate_limits (window_start);
comment on table ingest.rate_limits is 'Webhook request counters per source, IP and second. Old rows are cleared as new ones arrive.';
comment on column ingest.rate_limits.source is 'Source the request was for.';
comment on column ingest.rate_limits.ip is 'Caller IP address. 0.0.0.0 when unknown.';
comment on column ingest.rate_limits.window_start is 'Start of the one second window.';
comment on column ingest.rate_limits.hits is 'Requests in the window.';

create or replace function ingest.hit_rate_limit(p_source ingest.source_name, p_ip inet, p_limit integer default 50)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_hits integer;
begin
  insert into ingest.rate_limits (source, ip, window_start)
  values (p_source, coalesce(p_ip, '0.0.0.0'::inet), pg_catalog.date_trunc('second', pg_catalog.now()))
  on conflict (source, ip, window_start) do update set hits = ingest.rate_limits.hits + 1
  returning hits into v_hits;

  if pg_catalog.random() < 0.01 then
    delete from ingest.rate_limits where window_start < pg_catalog.now() - interval '1 hour';
  end if;

  return v_hits <= p_limit;
end;
$$;
comment on function ingest.hit_rate_limit(ingest.source_name, inet, integer) is 'Counts one webhook request. Returns false when the source and IP went over the limit in this second.';

-- Webhook secrets live in Supabase Vault, never in a table or in Git.
create or replace function ingest.webhook_secrets(p_source ingest.source_name)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(pg_catalog.array_agg(d.decrypted_secret order by d.name), '{}')
  from ingest.sources s
  join vault.decrypted_secrets d on d.name in (s.secret_name, s.secret_name || '_next')
  where s.name = p_source and s.is_active and s.secret_name is not null and d.decrypted_secret <> '';
$$;
comment on function ingest.webhook_secrets(ingest.source_name) is 'Active secrets for a source from Vault: the current one and, during a rotation, the next one.';

-- Store raw events. One call can store a batch (Zapier sends up to 500). A repeat of an event already
-- stored is reported as a duplicate and changes nothing.
create or replace function ingest.record_raw_events(
  p_source ingest.source_name,
  p_events jsonb,
  p_headers jsonb,
  p_request_ip inet,
  p_request_id text
)
returns table (idx integer, id uuid, duplicate boolean)
language plpgsql
set search_path = ''
as $$
declare
  e jsonb;
  i integer := 0;
  v_id uuid;
begin
  if pg_catalog.jsonb_typeof(p_events) <> 'array' then
    raise exception 'p_events must be a JSON array' using errcode = 'invalid_parameter_value';
  end if;

  for e in select value from pg_catalog.jsonb_array_elements(p_events) loop
    insert into ingest.raw_events (
      source, idempotency_key, source_event_id, event_type, occurred_at, headers, payload, payload_sha256,
      signature_valid, request_ip, request_id
    ) values (
      p_source,
      e ->> 'idempotency_key',
      e ->> 'source_event_id',
      e ->> 'event_type',
      (e ->> 'occurred_at')::timestamptz,
      coalesce(p_headers, '{}'::jsonb),
      e -> 'payload',
      e ->> 'payload_sha256',
      true,
      p_request_ip,
      p_request_id
    )
    on conflict (source, idempotency_key) do nothing
    returning ingest.raw_events.id into v_id;

    if v_id is null then
      select r.id into v_id from ingest.raw_events r
      where r.source = p_source and r.idempotency_key = e ->> 'idempotency_key';
      idx := i; id := v_id; duplicate := true;
    else
      idx := i; id := v_id; duplicate := false;
    end if;
    return next;
    i := i + 1;
    v_id := null;
  end loop;

  update ingest.sources set last_received_at = pg_catalog.now() where name = p_source;
end;
$$;
comment on function ingest.record_raw_events(ingest.source_name, jsonb, jsonb, inet, text) is 'Stores webhook events in the raw inbox. Each element holds idempotency_key, payload, payload_sha256 and optional source_event_id, event_type and occurred_at. Returns one row per element.';

-- Claim due events for the processor.
create or replace function ingest.claim_events(p_limit integer default 200, p_lock_seconds integer default 60)
returns setof ingest.raw_events
language sql
set search_path = ''
as $$
  with due as (
    select r.id
    from ingest.raw_events r
    join ingest.sources s on s.name = r.source and s.is_processing_enabled
    where (r.status in ('received', 'failed') and coalesce(r.next_attempt_at, r.received_at) <= pg_catalog.now())
       or (r.status = 'processing' and r.locked_until < pg_catalog.now())
    order by r.received_at
    limit p_limit
    for update of r skip locked
  )
  update ingest.raw_events r
  set status = 'processing',
      attempts = r.attempts + 1,
      locked_until = pg_catalog.now() + pg_catalog.make_interval(secs => p_lock_seconds)
  from due
  where r.id = due.id
  returning r.*;
$$;
comment on function ingest.claim_events(integer, integer) is 'Takes up to p_limit due events from sources the processor handles, marks them processing and holds them for p_lock_seconds.';

-- Alerts and review items, deduplicated.
create or replace function ops.raise_alert(p_kind text, p_severity ops.alert_severity, p_message text)
returns void
language sql
set search_path = ''
as $$
  insert into ops.alerts (kind, severity, message)
  values (p_kind, p_severity, p_message)
  on conflict (kind) where resolved_at is null
  do update set count = ops.alerts.count + 1, last_seen_at = pg_catalog.now(), message = excluded.message,
                severity = greatest(ops.alerts.severity, excluded.severity);
$$;
comment on function ops.raise_alert(text, ops.alert_severity, text) is 'Opens an alert, or raises the count of the open alert of the same kind.';

create or replace function ops.add_review_item(
  p_kind ops.review_kind, p_launch_id uuid, p_ref_table text, p_ref_id uuid, p_details jsonb
)
returns void
language sql
set search_path = ''
as $$
  insert into ops.review_queue (kind, launch_id, ref_table, ref_id, details)
  values (p_kind, p_launch_id, p_ref_table, p_ref_id, coalesce(p_details, '{}'::jsonb))
  on conflict (kind, ref_table, ref_id) where resolved_at is null do nothing;
$$;
comment on function ops.add_review_item(ops.review_kind, uuid, text, uuid, jsonb) is 'Adds an item to the review queue unless the same item is already open.';

create or replace function derived.mark_dirty(p_launch_id uuid)
returns void
language sql
set search_path = ''
as $$
  insert into derived.recompute_state (launch_id, is_dirty, dirty_since)
  values (p_launch_id, true, pg_catalog.now())
  on conflict (launch_id) do update
  set is_dirty = true, dirty_since = coalesce(derived.recompute_state.dirty_since, pg_catalog.now());
$$;
comment on function derived.mark_dirty(uuid) is 'Flags a launch for the next recompute.';

-- Finish or fail a claimed event.
create or replace function ingest.finish_event(
  p_id uuid, p_status ingest.event_status, p_target ingest.event_target, p_launch_id uuid, p_note text
)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_status not in ('processed', 'ignored', 'unmapped') then
    raise exception 'finish_event takes processed, ignored or unmapped, not %', p_status
      using errcode = 'invalid_parameter_value';
  end if;
  update ingest.raw_events
  set status = p_status, target = p_target, launch_id = coalesce(p_launch_id, launch_id), last_error = p_note,
      processed_at = pg_catalog.now(), locked_until = null, next_attempt_at = null
  where id = p_id;
  if p_status = 'processed' and p_launch_id is not null then
    perform derived.mark_dirty(p_launch_id);
  end if;
end;
$$;
comment on function ingest.finish_event(uuid, ingest.event_status, ingest.event_target, uuid, text) is 'Marks a claimed event processed, ignored or unmapped, and flags its launch for recompute when data changed.';

create or replace function ingest.fail_event(p_id uuid, p_error text, p_retry boolean default true)
returns ingest.event_status
language plpgsql
set search_path = ''
as $$
declare
  v_attempts integer;
  v_status ingest.event_status;
  -- Wait after attempt 1, 2, 3, 4 and 5. Attempt 6 failing makes the event dead.
  backoff constant interval[] := array['1 minute', '5 minutes', '15 minutes', '1 hour', '6 hours']::interval[];
begin
  select attempts into v_attempts from ingest.raw_events where id = p_id;
  if v_attempts is null then
    raise exception 'raw event % not found', p_id using errcode = 'no_data_found';
  end if;

  if v_attempts >= 6 or not p_retry then
    v_status := 'dead';
    update ingest.raw_events
    set status = 'dead', last_error = p_error, locked_until = null, next_attempt_at = null
    where id = p_id;
    insert into ingest.dead_letters (raw_event_id, attempts, error) values (p_id, v_attempts, p_error);
    perform ops.raise_alert('dead_letters', 'critical', 'Events failed 6 times and moved to dead letters. Check the admin area.');
  else
    v_status := 'failed';
    update ingest.raw_events
    set status = 'failed', last_error = p_error, locked_until = null,
        next_attempt_at = pg_catalog.now() + backoff[greatest(v_attempts, 1)]
    where id = p_id;
  end if;
  return v_status;
end;
$$;
comment on function ingest.fail_event(uuid, text, boolean) is 'Records a processing failure. Retries after 1 min, 5 min, 15 min, 1 h and 6 h. After 6 attempts, or at once when p_retry is false (for example a payload that fails validation), the event is dead and goes to dead letters with an alert.';

-- Event names to targets.
create or replace function ingest.match_event(p_source ingest.source_name, p_event_name text)
returns ingest.event_target
language sql
stable
set search_path = ''
as $$
  select m.target
  from ingest.event_map m
  where m.source = p_source and m.is_active and (
    (m.match_type = 'exact' and pg_catalog.lower(pg_catalog.btrim(p_event_name)) = pg_catalog.lower(m.match_value))
    or (m.match_type = 'prefix' and pg_catalog.lower(pg_catalog.btrim(p_event_name)) like pg_catalog.lower(m.match_value) || '%')
    or (m.match_type = 'regex' and p_event_name ~* m.match_value)
  )
  order by m.priority, m.match_value
  limit 1;
$$;
comment on function ingest.match_event(ingest.source_name, text) is 'Finds the target for an event name. Lowest priority number wins. Empty when no rule matches.';

create or replace function ingest.resolve_launch(p_label text)
returns uuid
language sql
stable
set search_path = ''
as $$
  select l.id from config.launches l
  where l.deleted_at is null and l.ghl_launch_label = pg_catalog.btrim(p_label)
  limit 1;
$$;
comment on function ingest.resolve_launch(text) is 'Finds the launch for a "Promo launch" label, exactly as legacy compares it (after trimming spaces).';

-- Attendees are matched to a contact by GHL ID, then by email: the first contact with that email
-- (legacy pushRec, which compares lower case emails). The comparison is on lower(text) on purpose: with an
-- empty search_path the citext "=" operator is not found and Postgres would compare case sensitively. Unmatched attendees keep an empty contact and count under All sources only.
create or replace function core.match_attendee(p_ghl_id text, p_email text)
returns uuid
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (select c.id from core.contacts c
     where p_ghl_id is not null and p_ghl_id <> '' and c.ghl_contact_id = p_ghl_id
     limit 1),
    (select c.id from core.contacts c
     where p_email is not null and p_email <> '' and pg_catalog.lower(c.email::text) = pg_catalog.lower(p_email)
     order by c.first_seen_at, c.id
     limit 1)
  );
$$;
comment on function core.match_attendee(text, text) is 'Contact for an attendee: by GHL contact ID, else the first contact with the same email (legacy rule).';

create or replace function ingest.current_launch()
returns uuid
language sql
stable
set search_path = ''
as $$
  select l.id from config.launches l where l.is_current and l.deleted_at is null limit 1;
$$;
comment on function ingest.current_launch() is 'The launch marked current.';

-- Event map seed. GHL rules mirror the legacy patterns (RX.reg, RX.refund, the balance event names,
-- soft app, breakout, challenge attendance). Zapier event types are exact.
insert into ingest.event_map (source, match_type, match_value, target, priority, notes) values
  ('ghl', 'regex', 'refund', 'refund_hint', 10, 'Legacy RX.refund. Money comes from Whop; this is a hint.'),
  ('ghl', 'regex', 'feeder\s*webinar\s*regist', 'optin', 20, 'Legacy RX.reg. Session is set by registration time.'),
  ('ghl', 'regex', 'backend\s*sale', 'be_sale_hint', 30, 'Balance payments, recognised by event name (legacy balanceOffers).'),
  ('ghl', 'regex', 'deposit|re-?sit', 'be_sale_hint', 40, 'Back end deposits and re-sits.'),
  ('ghl', 'regex', 'vip\s*ticket|friend.s\s*ticket|bring\s*a\s*friend|upgrade|general\s*(admission|ticket)', 'fe_sale_hint', 50, 'Front end purchases. Friend''s Ticket rows have no amount and stay touchpoints.'),
  ('ghl', 'regex', 'soft\s*app', 'soft_app', 60, 'Soft application form. Attribution rule 13 reads these.'),
  ('ghl', 'regex', 'breakout', 'breakout_attendance', 70, 'Breakout Session attendance (legacy /breakout/i).'),
  ('ghl', 'regex', '5-day\s*challenge\s*attended', 'challenge_attendance', 80, 'One event per challenge day.'),
  ('zapier', 'exact', 'ad_daily_stat', 'ad_daily_stat', 10, 'Paid ads row per ad per day. Upserted.'),
  ('zapier', 'exact', 'webinar_attendance', 'webinar_attendance', 10, 'Feeder, Encore 1 or Encore 2 attendee.'),
  ('zapier', 'exact', 'challenge_attendance', 'challenge_attendance', 10, 'Challenge day or Breakout Session attendee.'),
  ('zapier', 'exact', 'soft_app', 'soft_app', 10, 'Soft application form submission.'),
  ('zapier', 'exact', 'generic_event', 'generic_event', 10, 'Any other event. Shown on the Other events card.'),
  ('zapier', 'exact', 'smoke_test', 'ignore', 1, 'Health check after a deploy. Stored, processed and ignored. Never counted.')
on conflict do nothing;

select ops.apply_table_conventions();
