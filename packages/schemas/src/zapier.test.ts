import { describe, expect, it } from 'vitest';
import { describeIssues } from './index.ts';
import { adDailyStat, challengeAttendance, webinarAttendance, zapierBody, zapierEnvelope } from './zapier.ts';

describe('zapier envelope', () => {
  it('accepts a single envelope and a batch', () => {
    const one = { event_type: 'ad_daily_stat', data: { a: 1 } };
    expect(zapierBody.safeParse(one).success).toBe(true);
    expect(zapierBody.safeParse([one, one]).success).toBe(true);
  });
  it('treats an empty idempotency key as missing', () => {
    const r = zapierEnvelope.parse({ event_type: 'x', idempotency_key: '', data: {} });
    expect(r.idempotency_key).toBeUndefined();
  });
  it('refuses batches over 500 and bodies without data', () => {
    const one = { event_type: 'x', data: {} };
    expect(zapierBody.safeParse(Array.from({ length: 501 }, () => one)).success).toBe(false);
    expect(zapierBody.safeParse({ event_type: 'x' }).success).toBe(false);
  });
});

describe('ad_daily_stat', () => {
  const base = {
    date: '2026-11-12',
    campaign_name: '5DC Nov',
    spend: '$1,234.5',
    impressions: '12,000',
    link_clicks: 340,
  };
  it('reads money as whole cents and counts with commas', () => {
    const r = adDailyStat.parse(base);
    expect(r.spend).toBe(123450);
    expect(r.impressions).toBe(12000);
    expect(r.link_clicks).toBe(340);
  });
  it('reads numeric spend without float errors', () => {
    expect(adDailyStat.parse({ ...base, spend: 19.99 }).spend).toBe(1999);
    expect(adDailyStat.parse({ ...base, spend: '0.1' }).spend).toBe(10);
  });
  it('keeps long Meta IDs as text and refuses inexact numbers', () => {
    expect(adDailyStat.parse({ ...base, ad_id: '120212345678901234' }).ad_id).toBe('120212345678901234');
    const bad = adDailyStat.safeParse({ ...base, ad_id: 120212345678901234 });
    expect(bad.success).toBe(false);
    if (!bad.success) expect(describeIssues(bad.error.issues)).toMatch(/^ad_id: /);
  });
  it('names the exact field that failed', () => {
    const bad = adDailyStat.safeParse({ ...base, spend: 'twelve', date: '12/11/2026' });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      const text = describeIssues(bad.error.issues);
      expect(text).toContain('date:');
      expect(text).toContain('spend:');
    }
  });
});

describe('attendance', () => {
  it('only accepts the three sessions', () => {
    const ok = { session: 'Encore 1', attended_at: '2026-11-12 17:00', email: '' };
    const r = webinarAttendance.parse(ok);
    expect(r.email).toBeUndefined();
    expect(webinarAttendance.safeParse({ ...ok, session: 'Encore 3' }).success).toBe(false);
  });
  it('needs an event name for the challenge', () => {
    expect(challengeAttendance.safeParse({ event: ' ', attended_at: '2026-11-16' }).success).toBe(false);
  });
});
