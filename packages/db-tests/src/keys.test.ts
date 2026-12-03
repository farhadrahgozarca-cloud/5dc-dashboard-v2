import type { PGlite } from '@electric-sql/pglite';
import { emailKey, nameKey, phoneKey } from '@5dc/engine';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { freshDatabase } from './harness.ts';

// The database computes email_key, phone_key and name_key in SQL. The engine computes them in TypeScript.
// They must agree on every input, or contacts would match differently in the two places.

const fixed = [
  '',
  '   ',
  'J.Smith+5dc@Gmail.com',
  'j.smith+x@yahoo.com',
  'a.b.c@googlemail.com',
  '@gmail.com',
  'no-at-sign',
  'a@b@c.com',
  'first.last+tag+more@GMAIL.COM ',
  "  Mary-Jane  O'Brien, Jr. ",
  'Dr. (John) [Q] Public; Esq.',
  '+1 (208) 577-7377',
  '12085777377',
  '22085777377',
  '123456',
  '1234567',
  'tel: 44 20 7946 0958',
  'Ünïcödé Nàme',
  'tab\tseparated\tname',
];

const alphabet = 'aB.+@ _-1(),;:\'"[]9Gm';

function randomInput(seed: number): string {
  let x = seed;
  let out = '';
  const len = 1 + (seed % 24);
  for (let i = 0; i < len; i++) {
    x = (x * 1103515245 + 12345) % 2147483648;
    out += alphabet[x % alphabet.length];
  }
  if (seed % 3 === 0) out += '@gmail.com';
  return out;
}

const inputs = [...fixed, ...Array.from({ length: 300 }, (_, i) => randomInput(i + 1))];

let db: PGlite;

beforeAll(async () => {
  db = await freshDatabase();
});

afterAll(async () => {
  await db?.close();
});

describe('SQL matching keys equal the engine keys', () => {
  it('email_key, phone_key and name_key agree on every input', async () => {
    const res = await db.query<{ i: number; e: string; p: string; n: string }>(
      `select ord::int as i, core.email_key(v) as e, core.phone_key(v) as p, core.name_key(v) as n
       from unnest($1::text[]) with ordinality as t(v, ord)
       order by ord`,
      [inputs],
    );
    const mismatches: string[] = [];
    for (const row of res.rows) {
      const v = inputs[row.i - 1] ?? '';
      if (row.e !== emailKey(v))
        mismatches.push(`email_key(${JSON.stringify(v)}): sql=${row.e} ts=${emailKey(v)}`);
      if (row.p !== phoneKey(v))
        mismatches.push(`phone_key(${JSON.stringify(v)}): sql=${row.p} ts=${phoneKey(v)}`);
      if (row.n !== nameKey(v))
        mismatches.push(`name_key(${JSON.stringify(v)}): sql=${row.n} ts=${nameKey(v)}`);
    }
    expect(mismatches).toEqual([]);
    expect(res.rows).toHaveLength(inputs.length);
  });
});
