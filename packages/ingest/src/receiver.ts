import { toInstant } from '@5dc/engine';
import { describeIssues, zapierBatch, zapierEnvelope } from '@5dc/schemas';
import { sha256Hex, timingSafeEqual, verifyStandardWebhook } from './crypto.ts';
import type { RawEventInput, ReceiverStore, SourceName } from './db.ts';
import { IngestError, toIngestError } from './errors.ts';
import { ghlIdempotencyKey, zapierIdempotencyKey } from './idempotency.ts';
import { type Logger, jsonLogger } from './log.ts';

export const MAX_BODY_BYTES = 1024 * 1024;

/** Headers worth keeping with a raw event. Everything else (secrets, signatures, cookies) is dropped. */
const KEPT_HEADERS = [
  'content-type',
  'content-length',
  'user-agent',
  'webhook-id',
  'webhook-timestamp',
  'x-request-id',
];

export function keptHeaders(h: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of KEPT_HEADERS) {
    const v = h.get(name);
    if (v != null) out[name] = v.slice(0, 500);
  }
  return out;
}

const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-f:]+$/i;

/** Caller IP from the platform headers, or null when it does not look like an IP address. */
export function callerIp(h: Headers): string | null {
  const raw = (
    h.get('x-forwarded-for')?.split(',')[0] ??
    h.get('cf-connecting-ip') ??
    h.get('x-real-ip') ??
    ''
  ).trim();
  return IPV4.test(raw) || (raw.includes(':') && IPV6.test(raw)) ? raw : null;
}

export interface ReceiverOptions {
  store: ReceiverStore;
  now?: () => number;
  logger?: Logger;
  randomId?: () => string;
}

function json(status: number, body: unknown, requestId: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'x-request-id': requestId, 'cache-control': 'no-store' },
  });
}

async function readBody(req: Request): Promise<{ text: string; bytes: Uint8Array }> {
  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY_BYTES) throw new IngestError('E_TOO_LARGE', 'Body is larger than 1 MB.');
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.byteLength > MAX_BODY_BYTES) throw new IngestError('E_TOO_LARGE', 'Body is larger than 1 MB.');
  return { text: new TextDecoder().decode(bytes), bytes };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new IngestError('E_NOT_JSON', 'Body is not valid JSON.');
  }
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

/** Builds the raw events for one request. Only the envelope is read here; mapping happens in the processor. */
async function buildEvents(
  source: SourceName,
  body: unknown,
  bodySha: string,
  headers: Headers,
): Promise<RawEventInput[]> {
  if (source === 'zapier') {
    // Validated apart, so the error names the exact field.
    const parsed = Array.isArray(body) ? zapierBatch.safeParse(body) : zapierEnvelope.safeParse(body);
    if (!parsed.success)
      throw new IngestError('E_VALIDATION', `Invalid envelope. ${describeIssues(parsed.error.issues)}`);
    const list = Array.isArray(parsed.data) ? parsed.data : [parsed.data];
    const raw = Array.isArray(body) ? (body as unknown[]) : [body];
    return Promise.all(
      list.map(async (env, i) => {
        const element = raw[i];
        return {
          idempotency_key: await zapierIdempotencyKey(env),
          payload: element,
          payload_sha256: list.length === 1 ? bodySha : await sha256Hex(JSON.stringify(element)),
          source_event_id: env.idempotency_key ?? null,
          event_type: env.event_type,
          occurred_at: toInstant(env.occurred_at)?.iso ?? null,
        };
      }),
    );
  }

  if (!isObject(body)) throw new IngestError('E_NOT_JSON', 'Body must be a JSON object.');

  if (source === 'ghl') {
    const event = typeof body.event === 'string' ? body.event.trim() : '';
    const eventId = typeof body.event_id === 'string' && body.event_id.trim() ? body.event_id.trim() : null;
    return [
      {
        idempotency_key: await ghlIdempotencyKey(body, bodySha),
        payload: body,
        payload_sha256: bodySha,
        source_event_id: eventId,
        event_type: event || null,
        occurred_at: toInstant(body.occurred_at)?.iso ?? null,
      },
    ];
  }

  // Whop: the delivery ID header is the key. The body is stored as is; its fields are read only after a
  // real sample is saved (docs/payload-samples/whop).
  const deliveryId = headers.get('webhook-id') ?? '';
  return [
    {
      idempotency_key: `wh:${deliveryId}`,
      payload: body,
      payload_sha256: bodySha,
      source_event_id: deliveryId,
    },
  ];
}

/** One HTTP handler per source. Stores the raw event and answers fast; processing happens later. */
export function makeReceiver(source: SourceName, opts: ReceiverOptions): (req: Request) => Promise<Response> {
  const now = opts.now ?? Date.now;
  const logger = opts.logger ?? jsonLogger;
  const randomId = opts.randomId ?? (() => crypto.randomUUID());

  return async (req: Request): Promise<Response> => {
    const started = now();
    const incoming = req.headers.get('x-request-id');
    const requestId = incoming && /^[\w.-]{1,100}$/.test(incoming) ? incoming : randomId();
    const ip = callerIp(req.headers);
    let eventType: string | null = null;
    const done = (status: number, extra: Record<string, unknown> = {}) =>
      logger({
        level: status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info',
        msg: 'webhook',
        request_id: requestId,
        source,
        event_type: eventType,
        status,
        duration_ms: now() - started,
        ...extra,
      });

    try {
      if (req.method !== 'POST') throw new IngestError('E_METHOD', 'Use POST.');
      if (!(await opts.store.allowRequest(source, ip)))
        throw new IngestError('E_RATE_LIMIT', 'Too many requests. Slow down.');

      const { text, bytes } = await readBody(req);

      const secrets = await opts.store.secrets(source);
      if (!secrets.length) throw new IngestError('E_NOT_CONFIGURED', 'This endpoint is not configured yet.');

      if (source === 'whop') {
        const result = await verifyStandardWebhook({
          id: req.headers.get('webhook-id'),
          timestamp: req.headers.get('webhook-timestamp'),
          signatureHeader: req.headers.get('webhook-signature'),
          body: text,
          secrets,
          nowSeconds: Math.floor(now() / 1000),
        });
        if (result !== 'ok')
          throw new IngestError('E_SIGNATURE', 'Signature check failed.', { cause: result });
      } else {
        const given = req.headers.get('x-webhook-secret') ?? '';
        if (!given || !secrets.some((s) => timingSafeEqual(given, s)))
          throw new IngestError('E_SIGNATURE', 'Secret check failed.');
      }

      const body = parseJson(text);
      const bodySha = await sha256Hex(bytes);
      const events = await buildEvents(source, body, bodySha, req.headers);
      eventType = events.length === 1 ? (events[0]!.event_type ?? null) : `batch:${events.length}`;

      const recorded = await opts.store.record(source, events, keptHeaders(req.headers), ip, requestId);
      const fresh = recorded.filter((r) => !r.duplicate);

      if (recorded.length === 1) {
        const r = recorded[0]!;
        const status = r.duplicate ? 200 : 202;
        done(status, { raw_event_id: r.id, duplicate: r.duplicate });
        return json(status, { status: r.duplicate ? 'duplicate' : 'accepted', id: r.id }, requestId);
      }
      done(202, { accepted: fresh.length, duplicates: recorded.length - fresh.length });
      return json(
        202,
        {
          status: 'accepted',
          accepted: fresh.length,
          duplicates: recorded.length - fresh.length,
          ids: recorded.map((r) => r.id),
        },
        requestId,
      );
    } catch (err) {
      const e = toIngestError(err);
      // Bad signatures are logged (with the reason) but the payload is never stored.
      done(e.status, {
        code: e.code,
        reason: e.code === 'E_SIGNATURE' ? String(e.cause ?? 'secret') : undefined,
        error: e.status >= 500 ? String((err as Error)?.message ?? err) : undefined,
      });
      return json(
        e.status,
        { status: 'error', code: e.code, message: e.publicMessage, request_id: requestId },
        requestId,
      );
    }
  };
}
