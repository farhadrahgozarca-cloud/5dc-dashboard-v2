-- ingest: the raw webhook inbox. Every webhook is stored exactly as received before any logic runs,
-- so nothing is lost and any event can be replayed after a fix.

create type ingest.source_name as enum ('ghl', 'whop', 'zapier', 'legacy_import', 'admin');
comment on type ingest.source_name is 'Where an event came from.';

create type ingest.event_status as enum ('received', 'processing', 'processed', 'ignored', 'unmapped', 'failed', 'dead');
comment on type ingest.event_status is 'Processing state of a raw event. dead means it failed 6 times and moved to dead letters.';

create type ingest.match_type as enum ('exact', 'regex', 'prefix');
comment on type ingest.match_type is 'How an event map row compares the event name.';

create type ingest.event_target as enum (
  'optin', 'fe_sale_hint', 'be_sale_hint', 'refund_hint', 'webinar_attendance', 'challenge_attendance',
  'breakout_attendance', 'soft_app', 'ad_daily_stat', 'previous_vip_buyer', 'partner_upsert', 'generic_event', 'ignore'
);
comment on type ingest.event_target is 'Which clean table an event is mapped into. Unknown event names become generic_event.';

create table ingest.sources (
  id uuid primary key default gen_random_uuid(),
  name ingest.source_name not null unique,
  is_active boolean not null default true,
  secret_name text,
  last_received_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table ingest.sources is 'Webhook sources. Secrets live in Supabase Vault or Edge Function secrets, never in this table.';
comment on column ingest.sources.name is 'Source name.';
comment on column ingest.sources.is_active is 'False to refuse events from this source.';
comment on column ingest.sources.secret_name is 'Name of the secret that checks this source, not the secret itself.';
comment on column ingest.sources.last_received_at is 'When the last event from this source arrived.';

create table ingest.raw_events (
  id uuid primary key default gen_random_uuid(),
  source ingest.source_name not null,
  source_event_id text,
  idempotency_key text not null,
  event_type text,
  launch_id uuid references config.launches (id) on delete restrict,
  received_at timestamptz not null default now(),
  occurred_at timestamptz,
  headers jsonb not null default '{}'::jsonb,
  payload jsonb not null,
  payload_sha256 text not null check (payload_sha256 ~ '^[0-9a-f]{64}$'),
  signature_valid boolean,
  status ingest.event_status not null default 'received',
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  processed_at timestamptz,
  request_ip inet,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, idempotency_key)
);
create index raw_events_pending_idx on ingest.raw_events (status, received_at) where status in ('received', 'failed');
create index raw_events_received_at_brin on ingest.raw_events using brin (received_at);
create index raw_events_launch_id_idx on ingest.raw_events (launch_id);
comment on table ingest.raw_events is 'Every webhook body exactly as received. Only the status fields ever change. The same event delivered twice is stored once.';
comment on column ingest.raw_events.source is 'Which source sent the event.';
comment on column ingest.raw_events.source_event_id is 'The sender''s own event ID, when it has one.';
comment on column ingest.raw_events.idempotency_key is 'Key that makes a repeat delivery a duplicate. Rules per source are in docs/WEBHOOKS.md.';
comment on column ingest.raw_events.event_type is 'Event name or type sent by the source.';
comment on column ingest.raw_events.received_at is 'When the webhook arrived.';
comment on column ingest.raw_events.occurred_at is 'When the event happened, according to the sender.';
comment on column ingest.raw_events.headers is 'Request headers with secrets and personal data removed.';
comment on column ingest.raw_events.payload is 'The body exactly as received.';
comment on column ingest.raw_events.payload_sha256 is 'SHA-256 of the body, lower case hex.';
comment on column ingest.raw_events.signature_valid is 'Result of the signature or secret check. Events that fail are refused and never stored, so this is true or empty.';
comment on column ingest.raw_events.status is 'Processing state.';
comment on column ingest.raw_events.attempts is 'How many times processing was tried.';
comment on column ingest.raw_events.last_error is 'Last processing error, with the exact field path for validation errors.';
comment on column ingest.raw_events.processed_at is 'When processing finished.';
comment on column ingest.raw_events.request_ip is 'IP address the webhook came from.';

-- Raw events are evidence. Only the processing fields may change after insert.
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
     or new.created_at is distinct from old.created_at then
    raise exception 'ingest.raw_events rows are read only except status, attempts, last_error, processed_at and launch_id'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
comment on function ingest.guard_raw_event_update() is 'Trigger helper. Refuses changes to the stored webhook body and its metadata.';

create trigger raw_events_guard_update
before update on ingest.raw_events
for each row execute function ingest.guard_raw_event_update();

create table ingest.event_map (
  id uuid primary key default gen_random_uuid(),
  source ingest.source_name not null,
  match_type ingest.match_type not null default 'exact',
  match_value text not null,
  target ingest.event_target not null,
  priority integer not null default 100,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, match_type, match_value)
);
comment on table ingest.event_map is 'Maps an event name from a source to the clean table it belongs in. Editable in Admin. Filled from real payload samples in Phase 2.';
comment on column ingest.event_map.source is 'Source the rule applies to.';
comment on column ingest.event_map.match_type is 'How match_value is compared with the event name.';
comment on column ingest.event_map.match_value is 'Event name, prefix or regular expression.';
comment on column ingest.event_map.target is 'Clean table the event goes to.';
comment on column ingest.event_map.priority is 'Lower numbers are checked first.';
comment on column ingest.event_map.is_active is 'False to switch the rule off.';
comment on column ingest.event_map.notes is 'Why the rule exists.';

create table ingest.dead_letters (
  id uuid primary key default gen_random_uuid(),
  raw_event_id uuid not null references ingest.raw_events (id) on delete restrict,
  failed_at timestamptz not null default now(),
  attempts integer not null check (attempts >= 0),
  error text not null,
  stack text,
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null,
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index dead_letters_raw_event_id_idx on ingest.dead_letters (raw_event_id);
create index dead_letters_resolved_by_idx on ingest.dead_letters (resolved_by);
create index dead_letters_open_idx on ingest.dead_letters (failed_at) where resolved_at is null;
comment on table ingest.dead_letters is 'Events that failed processing 6 times. Shown in Admin with one click replay.';
comment on column ingest.dead_letters.failed_at is 'When the event was given up on.';
comment on column ingest.dead_letters.attempts is 'Attempts made before giving up.';
comment on column ingest.dead_letters.error is 'Last error message.';
comment on column ingest.dead_letters.stack is 'Last error stack, server side only.';
comment on column ingest.dead_letters.resolved_at is 'When an admin resolved it.';
comment on column ingest.dead_letters.resolved_by is 'Admin who resolved it.';
comment on column ingest.dead_letters.resolution_note is 'What the admin did.';
