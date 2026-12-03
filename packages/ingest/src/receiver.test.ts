import { describe, expect, it } from 'vitest';
import { signStandardWebhook } from './crypto.ts';
import type { RawEventInput, ReceiverStore, SourceName } from './db.ts';
import type { LogEntry } from './log.ts';
import { MAX_BODY_BYTES, callerIp, keptHeaders, makeReceiver } from './receiver.ts';

interface Stored {
  source: SourceName;
  event: RawEventInput;
  headers: Record<string, string>;
}

function fakeStore(opts: { secrets?: Record<string, string[]>; allow?: boolean; failRecord?: Error } = {}) {
  const stored: Stored[] = [];
  const keys = new Set<string>();
  const store: ReceiverStore = {
    async secrets(source) {
      return opts.secrets?.[source] ?? ['s3cret'];
    },
    async allowRequest() {
      return opts.allow ?? true;
    },
    async record(source, events, headers) {
      if (opts.failRecord) throw opts.failRecord;
      return events.map((event, idx) => {
        const k = `${source}|${event.idempotency_key}`;
        const duplicate = keys.has(k);
        if (!duplicate) {
          keys.add(k);
          stored.push({ source, event, headers });
        }
        return { idx, id: `id-${k}`, duplicate };
      });
    },
  };
  return { store, stored };
}

const NOW = 1_800_000_000_000;

function setup(source: SourceName, opts: Parameters<typeof fakeStore>[0] = {}) {
  const { store, stored } = fakeStore(opts);
  const logs: LogEntry[] = [];
  const handler = makeReceiver(source, {
    store,
    now: () => NOW,
    logger: (e) => logs.push(e),
    randomId: () => 'req-1',
  });
  return { handler, stored, logs };
}

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request('https://x.test/functions/v1/ingest', {
    method: 'POST',
    body,
    headers: { 'content-type': 'application/json', ...headers },
  });

describe('GHL and Zapier receivers', () => {
  it('stores a GHL event and answers 202 with the id and a request id', async () => {
    const { handler, stored, logs } = setup('ghl');
    const res = await handler(
      post(
        JSON.stringify({
          event: 'Feeder Webinar Registered',
          occurred_at: '2026-11-12 17:00',
          contact: { ghl_id: 'g1' },
        }),
        { 'x-webhook-secret': 's3cret' },
      ),
    );
    expect(res.status).toBe(202);
    expect(res.headers.get('x-request-id')).toBe('req-1');
    expect(await res.json()).toMatchObject({ status: 'accepted' });
    expect(stored[0]?.event.event_type).toBe('Feeder Webinar Registered');
    expect(stored[0]?.event.occurred_at).toBe('2026-11-12T17:00:00.000Z');
    expect(logs[0]).toMatchObject({ request_id: 'req-1', source: 'ghl', status: 202 });
  });

  it('answers 200 duplicate for the same event twice', async () => {
    const { handler, stored } = setup('ghl');
    const body = JSON.stringify({ event: 'x', event_id: 'e1' });
    expect((await handler(post(body, { 'x-webhook-secret': 's3cret' }))).status).toBe(202);
    const res = await handler(post(body, { 'x-webhook-secret': 's3cret' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: 'duplicate' });
    expect(stored).toHaveLength(1);
  });

  it('accepts the next secret during a rotation', async () => {
    const { handler } = setup('zapier', { secrets: { zapier: ['old', 'new'] } });
    const res = await handler(
      post(JSON.stringify({ event_type: 'x', data: {} }), { 'x-webhook-secret': 'new' }),
    );
    expect(res.status).toBe(202);
  });

  it('refuses a wrong or missing secret with 401 and stores nothing', async () => {
    const { handler, stored, logs } = setup('ghl');
    expect((await handler(post('{"event":"x"}', { 'x-webhook-secret': 'nope' }))).status).toBe(401);
    expect((await handler(post('{"event":"x"}'))).status).toBe(401);
    expect(stored).toHaveLength(0);
    expect(logs.every((l) => l.code === 'E_SIGNATURE')).toBe(true);
  });

  it('refuses bodies that are too large (413) or not JSON (400)', async () => {
    const { handler } = setup('ghl');
    const big = `{"event":"${'x'.repeat(MAX_BODY_BYTES)}"}`;
    expect((await handler(post(big, { 'x-webhook-secret': 's3cret' }))).status).toBe(413);
    const res = await handler(post('not json', { 'x-webhook-secret': 's3cret' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: 'E_NOT_JSON' });
  });

  it('rate limits (429) and needs POST (405)', async () => {
    expect(
      (await setup('ghl', { allow: false }).handler(post('{}', { 'x-webhook-secret': 's3cret' }))).status,
    ).toBe(429);
    expect((await setup('ghl').handler(new Request('https://x.test', { method: 'GET' }))).status).toBe(405);
  });

  it('answers 503 when no secret is set up or the database is down, without a stack trace', async () => {
    expect(
      (await setup('ghl', { secrets: { ghl: [] } }).handler(post('{}', { 'x-webhook-secret': 'a' }))).status,
    ).toBe(503);
    const down = Object.assign(new Error('connect ECONNREFUSED 10.0.0.1:5432'), { code: 'ECONNREFUSED' });
    const res = await setup('ghl', { failRecord: down }).handler(
      post('{"event":"x"}', { 'x-webhook-secret': 's3cret' }),
    );
    expect(res.status).toBe(503);
    const text = await res.text();
    expect(text).not.toContain('ECONNREFUSED');
    expect(text).not.toContain('at ');
  });

  it('stores each item of a Zapier batch and refuses an invalid envelope with the field path', async () => {
    const { handler, stored } = setup('zapier');
    const batch = [
      { event_type: 'ad_daily_stat', idempotency_key: 'a', data: { x: 1 } },
      { event_type: 'ad_daily_stat', idempotency_key: 'b', data: { x: 2 } },
    ];
    const res = await handler(post(JSON.stringify(batch), { 'x-webhook-secret': 's3cret' }));
    expect(res.status).toBe(202);
    expect(await res.json()).toMatchObject({ accepted: 2, duplicates: 0 });
    expect(stored.map((s) => s.event.idempotency_key)).toEqual(['key:a', 'key:b']);
    const bad = await handler(post(JSON.stringify({ event_type: 'x' }), { 'x-webhook-secret': 's3cret' }));
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as { message: string }).message).toContain('data:');
  });

  it('keeps only safe headers', () => {
    const kept = keptHeaders(
      new Headers({
        'x-webhook-secret': 's',
        authorization: 'Bearer x',
        cookie: 'c',
        'user-agent': 'GHL',
        'webhook-signature': 'v1,x',
      }),
    );
    expect(kept).toEqual({ 'user-agent': 'GHL' });
  });

  it('reads the caller IP only when it looks like one', () => {
    expect(callerIp(new Headers({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }))).toBe('203.0.113.9');
    expect(callerIp(new Headers({ 'x-forwarded-for': 'evil; drop' }))).toBeNull();
  });
});

describe('Whop receiver', () => {
  const secret = 'ws_test_secret';
  const body = JSON.stringify({ some: 'payload' });

  async function signed(id: string, ts: number, b = body) {
    return post(b, {
      'webhook-id': id,
      'webhook-timestamp': String(ts),
      'webhook-signature': await signStandardWebhook(secret, id, String(ts), b),
    });
  }

  it('stores a correctly signed event keyed by webhook-id', async () => {
    const { handler, stored } = setup('whop', { secrets: { whop: [secret] } });
    const res = await handler(await signed('msg_1', NOW / 1000));
    expect(res.status).toBe(202);
    expect(stored[0]?.event.idempotency_key).toBe('wh:msg_1');
    expect(stored[0]?.headers).toMatchObject({ 'webhook-id': 'msg_1' });
    expect(stored[0]?.headers['webhook-signature']).toBeUndefined();
  });

  it('refuses a bad signature and a replay older than 5 minutes', async () => {
    const { handler, stored } = setup('whop', { secrets: { whop: [secret] } });
    const tampered = await signed('msg_2', NOW / 1000);
    const forged = post('{"some":"other"}', Object.fromEntries(tampered.headers));
    expect((await handler(forged)).status).toBe(401);
    expect((await handler(await signed('msg_3', NOW / 1000 - 301))).status).toBe(401);
    expect(stored).toHaveLength(0);
  });
});
