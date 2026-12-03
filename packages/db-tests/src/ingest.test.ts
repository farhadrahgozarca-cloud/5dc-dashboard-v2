import type { PGlite, Transaction } from '@electric-sql/pglite';
import { type Db, dbReceiverStore, makeReceiver, processDue } from '@5dc/ingest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { freshDatabase } from './harness.ts';

// End to end on the real migrations: the Zapier receiver stores events, the processor maps them.

function pgliteDb(db: PGlite | Transaction): Db {
  return {
    async query<T>(text: string, params: readonly unknown[] = []) {
      return (await db.query<T>(text, [...params])).rows;
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>) {
      return (db as PGlite).transaction((tx) => fn(pgliteDb(tx)));
    },
  };
}

let pg: PGlite;
let db: Db;
let receive: (req: Request) => Promise<Response>;
const quiet = () => {};

beforeAll(async () => {
  pg = await freshDatabase();
  db = pgliteDb(pg);
  await pg.query(
    `insert into vault.decrypted_secrets (name, decrypted_secret) values ('5dc_zapier_webhook_secret', 'zap-secret')`,
  );
  receive = makeReceiver('zapier', { store: dbReceiverStore(db), logger: quiet });
});

afterAll(async () => {
  await pg?.close();
});

const send = (body: unknown) =>
  receive(
    new Request('https://x.test/functions/v1/ingest-zapier', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'x-webhook-secret': 'zap-secret', 'x-forwarded-for': '203.0.113.1' },
    }),
  );

const process = () => processDue(db, { logger: quiet });

async function rows<T>(sql: string): Promise<T[]> {
  return (await pg.query<T>(sql)).rows;
}

const LAUNCH = '5DC November 2026';

describe('Zapier events end to end', () => {
  it('upserts a paid ads row and keeps the newest numbers', async () => {
    const stat = (spend: string, key: string) => ({
      event_type: 'ad_daily_stat',
      idempotency_key: key,
      promo_launch: LAUNCH,
      data: {
        date: '2026-11-12',
        campaign_name: '5DC Nov',
        adset_name: 'Broad',
        ad_name: 'Video 1',
        ad_id: '120212345678901234',
        spend,
        impressions: '1,000',
        link_clicks: 25,
      },
    });
    expect((await send(stat('$10.00', 'ad-1'))).status).toBe(202);
    expect((await send(stat('$25.50', 'ad-2'))).status).toBe(202);
    const s = await process();
    expect(s).toMatchObject({ processed: 2, failed: 0, dead: 0 });
    const r = await rows<{ spend_cents: string; impressions: string }>(
      `select spend_cents, impressions from ads.daily_stats where ad_id = '120212345678901234'`,
    );
    expect(r).toHaveLength(1);
    expect(Number(r[0]!.spend_cents)).toBe(2550);
    expect(Number(r[0]!.impressions)).toBe(1000);
  });

  it('matches webinar attendees by GHL ID, then email, and counts rows with no launch for the current launch', async () => {
    await pg.query(
      `insert into core.contacts (ghl_contact_id, email, name) values ('ghl-1', 'Jane@Example.invalid', 'Jane Test')`,
    );
    await send([
      {
        event_type: 'webinar_attendance',
        data: { session: 'Feeder', ghl_id: 'ghl-1', attended_at: '2026-11-11 12:05' },
      },
      {
        event_type: 'webinar_attendance',
        data: { session: 'Encore 1', email: 'jane@example.invalid', attended_at: '2026-11-12 12:05' },
      },
      {
        event_type: 'webinar_attendance',
        data: { session: 'Encore 2', email: 'nobody@example.invalid', attended_at: '2026-11-15T12:05:00Z' },
      },
      { event_type: 'webinar_attendance', data: { session: 'Encore 2', attended_at: '2026-11-15 12:05' } },
    ]);
    const s = await process();
    expect(s).toMatchObject({ processed: 3, ignored: 1 });
    const r = await rows<{ session_short: string; matched: boolean; attended_at: Date }>(
      `select session_short, contact_id is not null as matched, attended_at from core.webinar_attendance order by attended_at`,
    );
    expect(r.map((x) => [x.session_short, x.matched])).toEqual([
      ['Feeder', true],
      ['Encore 1', true],
      ['Encore 2', false],
    ]);
    expect(r[0]!.attended_at.toISOString()).toBe('2026-11-11T12:05:00.000Z');
  });

  it('splits challenge days from Breakout Session rows', async () => {
    await send([
      {
        event_type: 'challenge_attendance',
        promo_launch: LAUNCH,
        data: { event: '5-Day Challenge Attended - Day 3', ghl_id: 'ghl-1', attended_at: '2026-11-18 18:00' },
      },
      {
        event_type: 'challenge_attendance',
        promo_launch: LAUNCH,
        data: { event: 'Breakout Session', name: 'Jane Test', attended_at: '2026-11-18 20:00' },
      },
    ]);
    expect(await process()).toMatchObject({ processed: 2 });
    expect(await rows(`select day_number from core.challenge_attendance`)).toEqual([{ day_number: 3 }]);
    expect(await rows(`select name_key from core.breakout_attendance`)).toEqual([{ name_key: 'jane test' }]);
  });

  it('keeps generic events without personal data', async () => {
    await send({
      event_type: 'generic_event',
      promo_launch: LAUNCH,
      occurred_at: '2026-11-13 09:00',
      data: {
        event_name: 'Bonus Call Booked',
        email: 'jane@example.invalid',
        data: { slot: 'AM', phone: '123', full_name: 'Jane' },
      },
    });
    expect(await process()).toMatchObject({ processed: 1 });
    const r = await rows<{ data: unknown; matched: boolean }>(
      `select data, contact_id is not null as matched from core.generic_events`,
    );
    expect(r).toEqual([{ data: { slot: 'AM' }, matched: true }]);
  });

  it('sends unknown types and unknown launches to the review queue, and bad data straight to dead letters', async () => {
    await send([
      { event_type: 'brand_new_type', promo_launch: LAUNCH, data: {} },
      {
        event_type: 'soft_app',
        promo_launch: 'Some Other Launch',
        data: { submitted_at: '2026-11-13 09:00' },
      },
      {
        event_type: 'ad_daily_stat',
        promo_launch: LAUNCH,
        data: { date: '12/11/2026', campaign_name: 'x', spend: 'lots', impressions: 1, link_clicks: 1 },
      },
    ]);
    const s = await process();
    expect(s).toMatchObject({ unmapped: 2, dead: 1 });
    expect(await rows(`select kind::text from ops.review_queue order by kind`)).toEqual([
      { kind: 'no_launch' },
      { kind: 'unmapped_event' },
    ]);
    const dead = await rows<{ last_error: string }>(
      `select last_error from ingest.raw_events where status = 'dead'`,
    );
    expect(dead[0]!.last_error).toContain('data.date');
    expect(dead[0]!.last_error).toContain('data.spend');
    expect(await rows(`select count(*)::int as n from ingest.dead_letters`)).toEqual([{ n: 1 }]);
  });

  it('a replayed event writes nothing twice', async () => {
    await pg.query(
      `update ingest.raw_events set status = 'received', attempts = 0 where target = 'webinar_attendance'`,
    );
    await process();
    expect(await rows(`select count(*)::int as n from core.webinar_attendance`)).toEqual([{ n: 3 }]);
  });

  it('flags the launch for recompute', async () => {
    expect(await rows(`select is_dirty from derived.recompute_state`)).toEqual([{ is_dirty: true }]);
  });
});
