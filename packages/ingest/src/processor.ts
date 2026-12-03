import type { Db } from './db.ts';
import { PermanentError } from './errors.ts';
import { type Logger, jsonLogger } from './log.ts';
import { processZapier } from './mappers/zapier.ts';

export interface ClaimedEvent {
  id: string;
  source: string;
  event_type: string | null;
  payload: unknown;
  occurred_at: Date | string | null;
  received_at: Date | string;
  attempts: number;
}

export interface Outcome {
  status: 'processed' | 'ignored' | 'unmapped';
  target: string | null;
  launchId: string | null;
  note?: string | null;
}

export interface BatchSummary {
  claimed: number;
  processed: number;
  ignored: number;
  unmapped: number;
  failed: number;
  dead: number;
}

/** Maps one claimed event inside a transaction. Each source gets a mapper once real samples exist. */
async function mapEvent(tx: Db, ev: ClaimedEvent): Promise<Outcome> {
  switch (ev.source) {
    case 'zapier':
      return processZapier(tx, ev);
    default:
      // Sources stay switched off (ingest.sources.is_processing_enabled) until their mapper exists,
      // so this only happens if someone switches one on too early.
      throw new PermanentError(`No mapper for source "${ev.source}" yet. Switch it off or add the mapper.`);
  }
}

export interface ProcessorOptions {
  limit?: number;
  lockSeconds?: number;
  /** Stop claiming new batches after this many milliseconds. */
  budgetMs?: number;
  now?: () => number;
  logger?: Logger;
}

/** Claims due events and maps each one in its own transaction. Failures are retried with backoff. */
export async function processDue(db: Db, opts: ProcessorOptions = {}): Promise<BatchSummary> {
  const now = opts.now ?? Date.now;
  const logger = opts.logger ?? jsonLogger;
  const started = now();
  const summary: BatchSummary = { claimed: 0, processed: 0, ignored: 0, unmapped: 0, failed: 0, dead: 0 };
  const limit = opts.limit ?? 200;

  while (now() - started < (opts.budgetMs ?? 40_000)) {
    const events = await db.query<ClaimedEvent>(
      'select id, source, event_type, payload, occurred_at, received_at, attempts from ingest.claim_events($1, $2)',
      [limit, opts.lockSeconds ?? 60],
    );
    if (!events.length) break;
    summary.claimed += events.length;

    for (const ev of events) {
      const t0 = now();
      try {
        const out = await db.transaction(async (tx) => {
          const o = await mapEvent(tx, ev);
          await tx.query('select ingest.finish_event($1, $2, $3, $4, $5)', [
            ev.id,
            o.status,
            o.target,
            o.launchId,
            o.note ?? null,
          ]);
          return o;
        });
        summary[out.status]++;
        logger({
          level: 'info',
          msg: 'event',
          raw_event_id: ev.id,
          source: ev.source,
          event_type: ev.event_type,
          status: out.status,
          target: out.target,
          duration_ms: now() - t0,
        });
      } catch (err) {
        const permanent = err instanceof PermanentError;
        const message = String((err as Error)?.message ?? err).slice(0, 2000);
        const rows = await db.query<{ status: string }>('select ingest.fail_event($1, $2, $3) as status', [
          ev.id,
          message,
          !permanent,
        ]);
        const status = rows[0]?.status === 'dead' ? 'dead' : 'failed';
        summary[status]++;
        logger({
          level: 'error',
          msg: 'event',
          raw_event_id: ev.id,
          source: ev.source,
          event_type: ev.event_type,
          status,
          error: message,
          duration_ms: now() - t0,
        });
      }
    }
    if (events.length < limit) break;
  }
  return summary;
}
