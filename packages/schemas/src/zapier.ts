import { z } from 'zod';
import { count, dateTimeText, idText, isoDate, jsonObject, moneyCents, optText, reqText } from './fields.ts';

/**
 * Zapier catch-all endpoint. We define this contract: each Zap sends this envelope with
 * "Webhooks by Zapier" (custom request). Field names follow the brief, section 8.4.
 * docs/WEBHOOKS.md shows how to fill each Zap.
 */

export const zapierEnvelope = z.object({
  event_type: z.string().trim().min(1).max(100),
  idempotency_key: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.string().trim().min(1).max(200).optional(),
  ),
  occurred_at: optText,
  promo_launch: optText,
  data: jsonObject,
});
export type ZapierEnvelope = z.infer<typeof zapierEnvelope>;

/** A batch of up to 500 envelopes. */
export const zapierBatch = z.array(zapierEnvelope).min(1).max(500);

/** A single envelope, or a batch of up to 500. */
export const zapierBody = z.union([zapierEnvelope, zapierBatch]);

/** Paid ads row per ad per day (Meta raw data sheet). */
export const adDailyStat = z.object({
  date: isoDate,
  campaign_name: reqText,
  campaign_id: idText,
  adset_name: optText,
  adset_id: idText,
  ad_name: optText,
  ad_id: idText,
  spend: moneyCents,
  impressions: count,
  link_clicks: count,
});

/** Feeder webinar attendee. Matched to a contact by GHL ID, then email (legacy rule). */
export const webinarAttendance = z.object({
  session: z.enum(['Feeder', 'Encore 1', 'Encore 2']),
  ghl_id: optText,
  email: optText,
  name: optText,
  attended_at: dateTimeText,
});

/** 5-Day Challenge attendee, or a Breakout Session attendee when the event says "breakout". */
export const challengeAttendance = z.object({
  event: reqText,
  ghl_id: optText,
  email: optText,
  name: optText,
  attended_at: dateTimeText,
});

/** Soft application form submission. */
export const softApp = z.object({
  ghl_id: optText,
  email: optText,
  name: optText,
  submitted_at: dateTimeText,
  answers: jsonObject.default({}),
});

/** Any other event. */
export const genericEvent = z.object({
  event_name: reqText,
  ghl_id: optText,
  email: optText,
  data: jsonObject.default({}),
});

export const zapierData = {
  ad_daily_stat: adDailyStat,
  webinar_attendance: webinarAttendance,
  challenge_attendance: challengeAttendance,
  soft_app: softApp,
  generic_event: genericEvent,
} as const;
export type ZapierTarget = keyof typeof zapierData;
