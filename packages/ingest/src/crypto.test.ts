import { describe, expect, it } from 'vitest';
import { sha256Hex, signStandardWebhook, timingSafeEqual, verifyStandardWebhook } from './crypto.ts';
import { canonicalJson, ghlIdempotencyKey, zapierIdempotencyKey } from './idempotency.ts';

describe('Standard Webhooks', () => {
  // Published test vector from the Standard Webhooks / Svix documentation.
  const vector = {
    secret: 'whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw',
    id: 'msg_p5jXN8AQM9LWM0D4loKWxJek',
    timestamp: '1614265330',
    body: '{"test": 2432232314}',
    signature: 'v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=',
  };

  it('matches the published test vector', async () => {
    expect(await signStandardWebhook(vector.secret, vector.id, vector.timestamp, vector.body)).toBe(
      vector.signature,
    );
    const r = await verifyStandardWebhook({
      id: vector.id,
      timestamp: vector.timestamp,
      signatureHeader: `v1,bogus ${vector.signature}`,
      body: vector.body,
      secrets: [vector.secret],
      nowSeconds: 1614265330 + 10,
    });
    expect(r).toBe('ok');
  });

  it('accepts a Whop style ws_ secret and either of two rotating secrets', async () => {
    const sig = await signStandardWebhook('ws_new', 'evt_1', '1000', '{}');
    const r = await verifyStandardWebhook({
      id: 'evt_1',
      timestamp: '1000',
      signatureHeader: sig,
      body: '{}',
      secrets: ['ws_old', 'ws_new'],
      nowSeconds: 1000,
    });
    expect(r).toBe('ok');
  });

  it('refuses a changed body, an old timestamp and missing headers', async () => {
    const sig = await signStandardWebhook('ws_a', 'evt_1', '1000', '{}');
    const base = {
      id: 'evt_1',
      timestamp: '1000',
      signatureHeader: sig,
      body: '{}',
      secrets: ['ws_a'],
      nowSeconds: 1000,
    };
    expect(await verifyStandardWebhook({ ...base, body: '{ }' })).toBe('bad_signature');
    expect(await verifyStandardWebhook({ ...base, secrets: ['ws_b'] })).toBe('bad_signature');
    expect(await verifyStandardWebhook({ ...base, nowSeconds: 1000 + 301 })).toBe('old_timestamp');
    expect(await verifyStandardWebhook({ ...base, nowSeconds: 1000 - 301 })).toBe('old_timestamp');
    expect(await verifyStandardWebhook({ ...base, id: null })).toBe('missing_headers');
  });
});

describe('helpers', () => {
  it('compares secrets safely', () => {
    expect(timingSafeEqual('abc', 'abc')).toBe(true);
    expect(timingSafeEqual('abc', 'abd')).toBe(false);
    expect(timingSafeEqual('abc', 'abcd')).toBe(false);
    expect(timingSafeEqual('', 'a')).toBe(false);
  });
  it('hashes like sha256sum', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('writes canonical JSON with sorted keys', () => {
    expect(canonicalJson({ b: 1, a: { d: [1, { y: 2, x: 1 }], c: null } })).toBe(
      '{"a":{"c":null,"d":[1,{"x":1,"y":2}]},"b":1}',
    );
  });
});

describe('idempotency keys', () => {
  it('Zapier: sender key wins, else the same data gives the same key in any key order', async () => {
    expect(await zapierIdempotencyKey({ event_type: 'x', idempotency_key: 'abc', data: {} })).toBe('key:abc');
    const a = await zapierIdempotencyKey({ event_type: 'x', data: { a: 1, b: 2 } });
    const b = await zapierIdempotencyKey({ event_type: 'x', data: { b: 2, a: 1 } });
    const c = await zapierIdempotencyKey({ event_type: 'y', data: { a: 1, b: 2 } });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
  it('GHL: event_id wins, else seconds within the same minute give the same key', async () => {
    expect(await ghlIdempotencyKey({ event_id: 'e1', event: 'x' }, 'sha')).toBe('evt:e1');
    const body = (t: string) => ({
      event: 'VIP Ticket Sale',
      occurred_at: t,
      contact: { ghl_id: 'g1' },
      purchase: { receipt_id: 'r1', amount: '37' },
    });
    const k1 = await ghlIdempotencyKey(body('2026-11-12T17:00:05Z'), 'sha');
    const k2 = await ghlIdempotencyKey(body('2026-11-12T17:00:55Z'), 'sha');
    const k3 = await ghlIdempotencyKey(body('2026-11-12T17:01:05Z'), 'sha');
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });
  it('GHL: a body that is not our template is keyed by its own hash', async () => {
    expect(await ghlIdempotencyKey({ contact_id: 'x' }, 'abc123')).toBe('sha:abc123');
  });
});
