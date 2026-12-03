import { z } from 'zod';

/**
 * Field helpers shared by the webhook schemas. Zapier and GHL often send "" for an empty field,
 * so optional text treats "" and null as missing.
 */

const blankToUndefined = (v: unknown): unknown => (v === '' || v === null ? undefined : v);

/** Optional trimmed text. "" and null become missing. */
export const optText = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? undefined : blankToUndefined(v)),
  z.string().trim().max(2000).optional(),
);

/** Required trimmed text, 1 to 500 characters. */
export const reqText = z.string().trim().min(1).max(500);

/**
 * An ID that may arrive as text or as a number. Numbers are accepted only when they are exact
 * integers, because Meta IDs are longer than JavaScript numbers can hold.
 */
export const idText = z.preprocess(
  blankToUndefined,
  z
    .union([
      z.string().trim().min(1).max(200),
      z
        .number()
        .refine(Number.isSafeInteger, 'ID number is too long to be exact. Send it as text.')
        .transform(String),
    ])
    .optional(),
);

const MONEY_RX = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/;

/** Money as whole cents. Accepts 12, 12.5, "12.50", "$1,234.56". Never uses floating point maths on text. */
export const moneyCents = z.union([z.number(), z.string()]).transform((v, ctx) => {
  const s = typeof v === 'number' ? (Number.isFinite(v) ? v.toFixed(2) : '') : v.trim();
  const m = s.match(MONEY_RX);
  if (!m) {
    ctx.addIssue({ code: 'custom', message: 'Expected an amount like 12.34 or $1,234.56' });
    return z.NEVER;
  }
  const whole = Number(m[1]!.replace(/,/g, ''));
  const cents = Number((m[2] ?? '').padEnd(2, '0'));
  return whole * 100 + cents;
});

/** A whole count. Accepts 1200, "1200", "1,200". */
export const count = z.union([z.number(), z.string()]).transform((v, ctx) => {
  const s = typeof v === 'number' ? String(v) : v.trim().replace(/,/g, '');
  if (!/^\d+$/.test(s) || !Number.isSafeInteger(Number(s))) {
    ctx.addIssue({ code: 'custom', message: 'Expected a whole number' });
    return z.NEVER;
  }
  return Number(s);
});

/** A calendar date, YYYY-MM-DD. */
export const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a date like 2026-11-12')
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), 'Not a real date');

/** Date and time text. Read later with the engine's toInstant (offset honoured, else UK time). */
export const dateTimeText = z.string().trim().min(1).max(64);

/** Free form JSON object. */
export const jsonObject = z.record(z.string(), z.unknown());
