/**
 * Text and number helpers, ported one for one from the legacy PS engine.
 * Each function names the legacy function it copies. Do not "improve" them:
 * the parity tests depend on identical behaviour, odd cases included.
 */

/** Legacy `norm`: null and undefined become '', everything else is a trimmed string. */
export function norm(v: unknown): string {
  return v == null ? '' : String(v).trim();
}

/** Legacy `lc`: trimmed and lower case. */
export function lc(v: unknown): string {
  return norm(v).toLowerCase();
}

/** Legacy `MIN_LOCAL`: email local parts shorter than this are never used for fuzzy matching. */
export const MIN_LOCAL = 6;

/** Legacy `nameKey`: lower case, punctuation . , ; : ' " ( ) [ ] replaced by spaces, single spaces. */
export function nameKey(n: unknown): string {
  return lc(n)
    .replace(/[.,;:'"()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Legacy `firstLast`: first and last word of a name key (middle names dropped). */
export function firstLast(n: string): string {
  const t = n.split(' ');
  return `${t[0] ?? ''} ${t[t.length - 1] ?? ''}`;
}

/** Legacy `editOne`: true when a and b differ by exactly one added, removed or changed character. */
export function editOne(a: string, b: string): boolean {
  if (a === b) return false;
  let la = a.length;
  let lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  if (la > lb) {
    const t = a;
    a = b;
    b = t;
    la = a.length;
    lb = b.length;
  }
  let i = 0;
  while (i < la && a.charCodeAt(i) === b.charCodeAt(i)) i++;
  if (la === lb) return a.slice(i + 1) === b.slice(i + 1);
  return a.slice(i) === b.slice(i + 1);
}

/**
 * Legacy `gmailKey` (source rule 11), also used as the stored `email_key`.
 * Lower case, a +tag is removed on every domain, dots are removed only for
 * gmail.com and googlemail.com, and googlemail.com becomes gmail.com.
 */
export function emailKey(e: unknown): string {
  const s = lc(e);
  const at = s.lastIndexOf('@');
  if (at <= 0) return s;
  let u = s.slice(0, at).split('+')[0] ?? '';
  let d = s.slice(at + 1);
  if (d === 'gmail.com' || d === 'googlemail.com') {
    u = u.replace(/\./g, '');
    d = 'gmail.com';
  }
  return `${u}@${d}`;
}

/** Legacy `localOf`: the part of an email key before the last @. */
export function localOf(k: string): string {
  return k.slice(0, k.lastIndexOf('@'));
}

/** Legacy `normPhone`: digits only, a leading 1 dropped from 11 digit numbers, '' when under 7 digits. */
export function phoneKey(p: unknown): string {
  let d = String(p ?? '').replace(/\D/g, '');
  if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
  return d.length >= 7 ? d : '';
}

/** Legacy `money`: keeps digits, dot and minus, returns 0 when nothing parses. */
export function money(v: unknown): number {
  const n = parseFloat(norm(v).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/** Dollars to whole cents, the only money unit the database stores. */
export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

/** Legacy `pct`: the first number in the text, or null when empty or when the text holds a $. */
export function pct(v: unknown): number | null {
  const s = norm(v);
  if (!s || /\$/.test(s)) return null;
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

/** Legacy `eplRate`: per lead rate in dollars when the terms mention EPL or "per lead", else null. */
export function eplRate(type: unknown, fe: unknown): number | null {
  const s = `${norm(type)} ${norm(fe)}`;
  if (!/\bepl\b|per\s*lead/i.test(s)) return null;
  const m = s.match(/\$\s*(\d+(?:\.\d+)?)/);
  return m?.[1] ? parseFloat(m[1]) : null;
}

/** Legacy `utmParts`: a utm value may hold several sources split by , ; | or spaces. */
export function utmParts(v: unknown): string[] {
  return String(v ?? '')
    .split(/[,;|\s]+/)
    .filter(Boolean);
}
