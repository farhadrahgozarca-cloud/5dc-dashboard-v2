import { toInstant } from '@5dc/engine';
import {
  type ZapierTarget,
  adDailyStat,
  challengeAttendance,
  describeIssues,
  genericEvent,
  softApp,
  webinarAttendance,
  zapierEnvelope,
} from '@5dc/schemas';
import type { Db } from '../db.ts';
import { PermanentError } from '../errors.ts';
import type { ClaimedEvent, Outcome } from '../processor.ts';

const ATTENDANCE = new Set<string>(['webinar_attendance', 'challenge_attendance']);

function parse<T>(
  schema: {
    safeParse(
      v: unknown,
    ):
      | { success: true; data: T }
      | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } };
  },
  value: unknown,
): T {
  const r = schema.safeParse(value);
  if (!r.success)
    throw new PermanentError(
      `Invalid data. ${describeIssues(r.error.issues.map((i) => ({ ...i, path: ['data', ...i.path] })))}`,
    );
  return r.data;
}

function instant(raw: string, field: string): string {
  const i = toInstant(raw);
  if (!i) throw new PermanentError(`Invalid data. data.${field}: cannot read the date "${raw.slice(0, 40)}"`);
  return i.iso;
}

async function one<T>(tx: Db, text: string, params: unknown[]): Promise<T | undefined> {
  return (await tx.query<T>(text, params))[0];
}

/** Legacy dayNum: "Day 3" is 3, names without a number (Bonus Day) sort last as 999. */
export function dayNumber(label: string): number {
  const m = label.match(/day\s*(\d+)/i);
  return m ? Number(m[1]) : 999;
}

/** Drops fields that usually hold personal data before an event is kept as a generic event. */
export function withoutPersonalData(data: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(data).filter(([k]) => !/e-?mail|phone|mobile|name/i.test(k)));
}

export async function processZapier(tx: Db, ev: ClaimedEvent): Promise<Outcome> {
  const env = zapierEnvelope.safeParse(ev.payload);
  if (!env.success) throw new PermanentError(`Invalid envelope. ${describeIssues(env.error.issues)}`);
  const { event_type, promo_launch, data } = env.data;

  const target =
    (
      await one<{ target: string | null }>(tx, 'select ingest.match_event($1, $2) as target', [
        'zapier',
        event_type,
      ])
    )?.target ?? null;
  if (!target) {
    await tx.query('select ops.add_review_item($1, null, $2, $3, $4::text::jsonb)', [
      'unmapped_event',
      'ingest.raw_events',
      ev.id,
      JSON.stringify({ source: 'zapier', event_type }),
    ]);
    return {
      status: 'unmapped',
      target: null,
      launchId: null,
      note: `Unknown event_type "${event_type}". Add it to the event map.`,
    };
  }
  if (target === 'ignore')
    return { status: 'ignored', target, launchId: null, note: 'Event map says ignore.' };

  // Launch: by label. Attendance rows without a label count for the current launch (legacy rule:
  // attendee and challenge rows are skipped only when their launch is set and different).
  let launchId: string | null = null;
  if (promo_launch) {
    launchId =
      (await one<{ id: string | null }>(tx, 'select ingest.resolve_launch($1) as id', [promo_launch]))?.id ??
      null;
  } else if (ATTENDANCE.has(target)) {
    launchId = (await one<{ id: string | null }>(tx, 'select ingest.current_launch() as id', []))?.id ?? null;
  }
  if (!launchId) {
    await tx.query('select ops.add_review_item($1, null, $2, $3, $4::text::jsonb)', [
      'no_launch',
      'ingest.raw_events',
      ev.id,
      JSON.stringify({ source: 'zapier', event_type, promo_launch: promo_launch ?? null }),
    ]);
    return {
      status: 'unmapped',
      target,
      launchId: null,
      note: promo_launch ? `Unknown promo_launch "${promo_launch}".` : 'No promo_launch sent.',
    };
  }

  switch (target as ZapierTarget) {
    case 'ad_daily_stat':
      return writeAdStat(tx, ev, launchId, data);
    case 'webinar_attendance':
      return writeWebinar(tx, ev, launchId, data);
    case 'challenge_attendance':
      return writeChallenge(tx, ev, launchId, data);
    case 'soft_app':
      return writeSoftApp(tx, ev, launchId, data);
    case 'generic_event':
      return writeGeneric(tx, ev, launchId, data, env.data.occurred_at);
    default:
      throw new PermanentError(`No Zapier mapper for target "${target}".`);
  }
}

async function writeAdStat(tx: Db, ev: ClaimedEvent, launchId: string, raw: unknown): Promise<Outcome> {
  const d = parse(adDailyStat, raw);
  const cols = [
    launchId,
    d.date,
    d.campaign_name,
    d.campaign_id ?? null,
    d.adset_name ?? null,
    d.adset_id ?? null,
    d.ad_name ?? null,
    d.ad_id ?? null,
    d.spend,
    d.impressions,
    d.link_clicks,
    ev.id,
  ];
  const set = `campaign_name = excluded.campaign_name, campaign_id = excluded.campaign_id, adset_name = excluded.adset_name,
    adset_id = excluded.adset_id, ad_name = excluded.ad_name, spend_cents = excluded.spend_cents, impressions = excluded.impressions,
    link_clicks = excluded.link_clicks, raw_event_id = excluded.raw_event_id`;
  // Meta numbers grow during the day. A late replay of an older event must not overwrite newer numbers.
  const newerOnly = `where ads.daily_stats.raw_event_id is null
    or (select received_at from ingest.raw_events where id = ads.daily_stats.raw_event_id)
       <= (select received_at from ingest.raw_events where id = excluded.raw_event_id)`;
  const insert = `insert into ads.daily_stats (launch_id, stat_date, campaign_name, campaign_id, adset_name, adset_id, ad_name, ad_id,
    spend_cents, impressions, link_clicks, raw_event_id) values ($1, $2::date, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`;
  if (d.ad_id) {
    await tx.query(
      `${insert} on conflict (launch_id, stat_date, ad_id) where ad_id is not null do update set ${set} ${newerOnly}`,
      cols,
    );
  } else {
    await tx.query(
      `${insert} on conflict (launch_id, stat_date, campaign_name, coalesce(adset_name, ''), coalesce(ad_name, '')) where ad_id is null do update set ${set} ${newerOnly}`,
      cols,
    );
  }
  return { status: 'processed', target: 'ad_daily_stat', launchId };
}

async function matchContact(
  tx: Db,
  ghlId: string | undefined,
  email: string | undefined,
): Promise<string | null> {
  return (
    (
      await one<{ id: string | null }>(tx, 'select core.match_attendee($1, $2) as id', [
        ghlId ?? null,
        email?.toLowerCase() ?? null,
      ])
    )?.id ?? null
  );
}

async function writeWebinar(tx: Db, ev: ClaimedEvent, launchId: string, raw: unknown): Promise<Outcome> {
  const d = parse(webinarAttendance, raw);
  if (!d.ghl_id && !d.email)
    return {
      status: 'ignored',
      target: 'webinar_attendance',
      launchId,
      note: 'No GHL ID and no email. Legacy skips these rows.',
    };
  const at = instant(d.attended_at, 'attended_at');
  const contactId = await matchContact(tx, d.ghl_id, d.email);
  await tx.query(
    `insert into core.webinar_attendance (launch_id, session_short, contact_id, ghl_contact_id, email, attended_at, raw_event_id)
     values ($1, $2, $3, $4, $5, $6, $7) on conflict (raw_event_id) do nothing`,
    [launchId, d.session, contactId, d.ghl_id ?? null, d.email?.toLowerCase() ?? null, at, ev.id],
  );
  return { status: 'processed', target: 'webinar_attendance', launchId };
}

async function writeChallenge(tx: Db, ev: ClaimedEvent, launchId: string, raw: unknown): Promise<Outcome> {
  const d = parse(challengeAttendance, raw);
  const at = instant(d.attended_at, 'attended_at');
  // Breakout Session rows are counted by name and never matched to contacts (legacy).
  if (/breakout/i.test(d.event)) {
    await tx.query(
      `insert into core.breakout_attendance (launch_id, name, email, attended_at, raw_event_id)
       values ($1, $2, $3, $4, $5) on conflict (raw_event_id) do nothing`,
      [launchId, d.name ?? '', d.email?.toLowerCase() ?? null, at, ev.id],
    );
    return { status: 'processed', target: 'breakout_attendance', launchId };
  }
  if (!d.ghl_id && !d.email)
    return {
      status: 'ignored',
      target: 'challenge_attendance',
      launchId,
      note: 'No GHL ID and no email. Legacy skips these rows.',
    };
  const contactId = await matchContact(tx, d.ghl_id, d.email);
  await tx.query(
    `insert into core.challenge_attendance (launch_id, day_label, day_number, contact_id, ghl_contact_id, email, attended_at, raw_event_id)
     values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (raw_event_id) do nothing`,
    [
      launchId,
      d.event,
      dayNumber(d.event),
      contactId,
      d.ghl_id ?? null,
      d.email?.toLowerCase() ?? null,
      at,
      ev.id,
    ],
  );
  return { status: 'processed', target: 'challenge_attendance', launchId };
}

async function writeSoftApp(tx: Db, ev: ClaimedEvent, launchId: string, raw: unknown): Promise<Outcome> {
  const d = parse(softApp, raw);
  const at = instant(d.submitted_at, 'submitted_at');
  const contactId = await matchContact(tx, d.ghl_id, d.email);
  await tx.query(
    `insert into core.soft_apps (launch_id, contact_id, submitted_at, answers, raw_event_id)
     values ($1, $2, $3, $4::text::jsonb, $5) on conflict (raw_event_id) do nothing`,
    [launchId, contactId, at, JSON.stringify(d.answers), ev.id],
  );
  return { status: 'processed', target: 'soft_app', launchId };
}

async function writeGeneric(
  tx: Db,
  ev: ClaimedEvent,
  launchId: string,
  raw: unknown,
  occurredRaw: string | undefined,
): Promise<Outcome> {
  const d = parse(genericEvent, raw);
  const at = occurredRaw ? instant(occurredRaw, 'occurred_at') : new Date(ev.received_at).toISOString();
  const contactId = await matchContact(tx, d.ghl_id, d.email);
  await tx.query(
    `insert into core.generic_events (launch_id, contact_id, source, event_name, occurred_at, data, raw_event_id)
     values ($1, $2, 'zapier', $3, $4, $5::text::jsonb, $6) on conflict (raw_event_id) do nothing`,
    [launchId, contactId, d.event_name, at, JSON.stringify(withoutPersonalData(d.data)), ev.id],
  );
  return { status: 'processed', target: 'generic_event', launchId };
}
