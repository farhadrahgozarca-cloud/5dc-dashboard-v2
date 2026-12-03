import { toInstant } from '@5dc/engine';
import { sha256Hex } from './crypto.ts';

/** JSON with keys sorted at every level, so the same data always gives the same text. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
}

const str = (v: unknown): string => (v == null ? '' : String(v).trim());

function at(obj: unknown, ...path: string[]): unknown {
  let cur = obj;
  for (const p of path) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[p];
  }
  return cur;
}

/**
 * GHL key (brief 8.2). These paths are in the body template we give GHL (docs/WEBHOOKS.md), not in a GHL
 * format we guessed. event_id when the workflow sends one, else SHA-256 of
 * ghl_id | event | occurred_at to the minute | receipt_id | amount.
 * A body without an event name (not our template) is keyed by its own hash, so it is still captured.
 */
export async function ghlIdempotencyKey(body: unknown, bodySha256: string): Promise<string> {
  const eventId = str(at(body, 'event_id'));
  if (eventId) return `evt:${eventId}`;
  const event = str(at(body, 'event'));
  if (!event) return `sha:${bodySha256}`;
  const occurredRaw = str(at(body, 'occurred_at'));
  const instant = toInstant(occurredRaw);
  const minute = instant ? instant.iso.slice(0, 16) : occurredRaw;
  const parts = [
    str(at(body, 'contact', 'ghl_id')),
    event,
    minute,
    str(at(body, 'purchase', 'receipt_id')),
    str(at(body, 'purchase', 'amount')),
  ];
  return `h:${await sha256Hex(parts.join('|'))}`;
}

/** Zapier key (brief 8.4): the sender's idempotency_key, else SHA-256 of event_type + canonical JSON of data. */
export async function zapierIdempotencyKey(envelope: {
  event_type: string;
  idempotency_key?: string | undefined;
  data: unknown;
}): Promise<string> {
  if (envelope.idempotency_key) return `key:${envelope.idempotency_key}`;
  return `h:${await sha256Hex(envelope.event_type + canonicalJson(envelope.data))}`;
}
