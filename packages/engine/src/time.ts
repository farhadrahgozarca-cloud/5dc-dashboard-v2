/**
 * Date and time helpers.
 *
 * `parseDT` is a one for one port of the legacy `parseDT`. Legacy reads every date as a wall clock time and
 * never looks at an offset. The new system stores real instants, so `toInstant` adds one rule on top:
 * an explicit offset (Z or +01:00) is honoured; a time without one is read in the launch time zone,
 * which for the 5DC launches is Europe/London (legacy column B rule).
 */

const pad = (n: number): string => String(n).padStart(2, '0');

/** Legacy `MONTHS`. */
const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

/** A wall clock time as legacy holds it. `t` is the wall time read as if it were UTC (legacy behaviour). */
export interface WallTime {
  y: number;
  mo: number;
  d: number;
  h: number;
  mi: number;
  s: number;
  t: number;
  day: string;
}

/** Legacy `mk`. */
function mk(y: number, mo: number, d: number, h: number, mi: number, s: number): WallTime | null {
  if (!(y > 1900 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && h >= 0 && h < 24 && mi >= 0 && mi < 60))
    return null;
  return { y, mo, d, h, mi, s, t: Date.UTC(y, mo - 1, d, h, mi, s || 0), day: `${y}-${pad(mo)}-${pad(d)}` };
}

/** Legacy `to24`. */
function to24(h: number, ap: string | undefined): number {
  if (!ap) return h;
  const pm = ap.toLowerCase() === 'p';
  if (pm && h < 12) return h + 12;
  if (!pm && h === 12) return 0;
  return h;
}

const WS_RX = /[\u00a0\u2007\u2009\u202f\s]+/g;

/** Legacy `parseDT`: reads YYYY-MM-DD [HH:MM[:SS]] [AM/PM], M/D/YYYY [h:mm [AM/PM]] and "Nov 12, 2026". */
export function parseDT(raw: unknown): WallTime | null {
  const s = String(raw == null ? '' : raw)
    .replace(WS_RX, ' ')
    .trim();
  if (!s) return null;
  let m = s.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?:\.\d+)?\s*([AaPp])?\.?[Mm]?)?/,
  );
  if (m) return mk(+m[1]!, +m[2]!, +m[3]!, to24(m[4] ? +m[4] : 0, m[7]), m[5] ? +m[5] : 0, m[6] ? +m[6] : 0);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?\s*([AaPp])?)?/);
  if (m) return mk(+m[3]!, +m[1]!, +m[2]!, to24(m[4] ? +m[4] : 0, m[7]), m[5] ? +m[5] : 0, m[6] ? +m[6] : 0);
  m = s.match(/^([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/);
  const mon = m ? MONTHS[m[1]!.slice(0, 3).toLowerCase()] : undefined;
  if (m && mon) return mk(+m[3]!, mon, +m[2]!, 0, 0, 0);
  return null;
}

/** Offset of a time zone at an instant, in milliseconds (local minus UTC). */
export function zoneOffsetMs(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(utcMs));
  const get = (type: string): number => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const local = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return local - Math.floor(utcMs / 1000) * 1000;
}

/**
 * The instant of a wall clock time in a time zone. When the clocks go back (a time happens twice) the
 * earlier instant wins. When the clocks go forward (a time never happens) the offset before the change is used.
 */
export function wallTimeToUtc(w: WallTime, timeZone: string): number {
  const guess = w.t;
  const before = zoneOffsetMs(guess - 12 * 3600_000, timeZone);
  const after = zoneOffsetMs(guess + 12 * 3600_000, timeZone);
  const valid = [guess - before, guess - after].filter((c) => zoneOffsetMs(c, timeZone) === guess - c);
  return valid.length ? Math.min(...valid) : guess - before;
}

const OFFSET_RX = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)\s*(Z|[+-]\d{2}:?\d{2})$/i;

export interface Instant {
  /** ISO 8601 in UTC. */
  iso: string;
  /** True when the input had no offset and was read in the given time zone. */
  zoneAssumed: boolean;
}

/** Reads a date and time into an instant. Explicit offsets win; otherwise legacy parseDT in the time zone. */
export function toInstant(raw: unknown, timeZone = 'Europe/London'): Instant | null {
  const s = String(raw == null ? '' : raw)
    .replace(WS_RX, ' ')
    .trim();
  if (!s) return null;
  const off = s.match(OFFSET_RX);
  if (off) {
    const zone = off[3]!.toUpperCase() === 'Z' ? 'Z' : off[3]!.replace(/^([+-]\d{2})(\d{2})$/, '$1:$2');
    const ms = Date.parse(`${off[1]}T${off[2]}${zone}`);
    return Number.isFinite(ms) ? { iso: new Date(ms).toISOString(), zoneAssumed: false } : null;
  }
  const w = parseDT(s);
  if (!w) return null;
  return { iso: new Date(wallTimeToUtc(w, timeZone)).toISOString(), zoneAssumed: true };
}
