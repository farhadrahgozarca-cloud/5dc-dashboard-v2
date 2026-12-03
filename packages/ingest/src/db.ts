/**
 * The small database interface the receivers and the processor need. The Edge Functions back it with
 * postgres.js over SUPABASE_DB_URL; tests back it with PGlite running the real migrations.
 */
export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: readonly unknown[]): Promise<T[]>;
  /** Runs fn in one transaction. Rolls back when fn throws. */
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
}

/** The part of postgres.js we use. Typed by shape so this package does not depend on it. */
export interface PostgresJs {
  unsafe(text: string, params?: unknown[]): Promise<unknown>;
  begin<T>(fn: (tx: PostgresJs) => Promise<T>): Promise<unknown>;
}

/**
 * Adapter for postgres.js, used by the Edge Functions.
 * JSON goes in as text and is cast with $n::text::jsonb. postgres.js encodes a parameter that Postgres
 * types as jsonb with JSON.stringify again, so a plain $n::jsonb would store our JSON as one string.
 * db-safety.test.ts checks every query for this.
 */
export function postgresJsDb(sql: PostgresJs): Db {
  return {
    async query<T>(text: string, params: readonly unknown[] = []): Promise<T[]> {
      return (await sql.unsafe(text, [...params])) as T[];
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      return (await sql.begin((tx) => fn(postgresJsDb(tx)))) as T;
    },
  };
}

export interface RawEventInput {
  idempotency_key: string;
  payload: unknown;
  payload_sha256: string;
  source_event_id?: string | null;
  event_type?: string | null;
  occurred_at?: string | null;
}

export interface RecordedEvent {
  idx: number;
  id: string;
  duplicate: boolean;
}

export type SourceName = 'ghl' | 'whop' | 'zapier';

/** Database calls of the receivers, as one object so tests can swap them. */
export interface ReceiverStore {
  secrets(source: SourceName): Promise<string[]>;
  allowRequest(source: SourceName, ip: string | null): Promise<boolean>;
  record(
    source: SourceName,
    events: RawEventInput[],
    headers: Record<string, string>,
    ip: string | null,
    requestId: string,
  ): Promise<RecordedEvent[]>;
}

/** Webhook secrets change rarely. Cache them per isolate for a minute. */
const SECRET_TTL_MS = 60_000;

export function dbReceiverStore(db: Db, now: () => number = Date.now): ReceiverStore {
  const cache = new Map<SourceName, { at: number; value: string[] }>();
  return {
    async secrets(source) {
      const hit = cache.get(source);
      if (hit && now() - hit.at < SECRET_TTL_MS) return hit.value;
      const rows = await db.query<{ secrets: string[] | null }>(
        'select ingest.webhook_secrets($1) as secrets',
        [source],
      );
      const value = rows[0]?.secrets ?? [];
      cache.set(source, { at: now(), value });
      return value;
    },
    async allowRequest(source, ip) {
      const rows = await db.query<{ ok: boolean }>('select ingest.hit_rate_limit($1, $2::inet) as ok', [
        source,
        ip,
      ]);
      return rows[0]?.ok ?? true;
    },
    async record(source, events, headers, ip, requestId) {
      return db.query<RecordedEvent>(
        'select idx, id, duplicate from ingest.record_raw_events($1, $2::text::jsonb, $3::text::jsonb, $4::inet, $5)',
        [source, JSON.stringify(events), JSON.stringify(headers), ip, requestId],
      );
    },
  };
}
