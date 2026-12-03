// @ts-nocheck: Deno entry point. Logic lives in ../src and is tested with Vitest.
import { timingSafeEqual } from '../src/crypto.ts';
import { looksLikeDbOutage } from '../src/errors.ts';
import { jsonLogger } from '../src/log.ts';
import { processDue } from '../src/processor.ts';
import { db } from './_runtime.ts';

let secretCache: { at: number; value: string | null } | null = null;

async function processorSecret(): Promise<string | null> {
  if (secretCache && Date.now() - secretCache.at < 60_000) return secretCache.value;
  const rows = await db.query<{ s: string | null }>('select ops.processor_secret() as s');
  secretCache = { at: Date.now(), value: rows[0]?.s ?? null };
  return secretCache.value;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json(405, { status: 'error', code: 'E_METHOD' });
  try {
    const expected = await processorSecret();
    const given = req.headers.get('x-cron-secret') ?? '';
    if (!expected || !given || !timingSafeEqual(given, expected))
      return json(401, { status: 'error', code: 'E_SIGNATURE' });
    const summary = await processDue(db, { budgetMs: 40_000 });
    jsonLogger({ level: 'info', msg: 'process-events', ...summary });
    return json(200, { status: 'ok', ...summary });
  } catch (err) {
    jsonLogger({ level: 'error', msg: 'process-events', error: String(err?.message ?? err) });
    return json(looksLikeDbOutage(err) ? 503 : 500, {
      status: 'error',
      code: looksLikeDbOutage(err) ? 'E_DB_UNAVAILABLE' : 'E_INTERNAL',
    });
  }
});
