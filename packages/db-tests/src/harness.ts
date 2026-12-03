import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { pgtap } from '@electric-sql/pglite-pgtap';

const here = dirname(fileURLToPath(import.meta.url));
export const repoRoot = join(here, '..', '..', '..');
export const migrationsDir = join(repoRoot, 'supabase', 'migrations');
export const pgTapDir = join(repoRoot, 'supabase', 'tests', 'database');

export function sqlFiles(dir: string, suffix = '.sql'): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(suffix))
    .sort();
}

/** A fresh in-memory Postgres with the Supabase stand ins and every migration applied, in file name order. */
export async function freshDatabase(): Promise<PGlite> {
  const db = await PGlite.create({ extensions: { btree_gist, citext, pg_trgm, pgtap } });
  await db.exec(readFileSync(join(here, 'supabase-stubs.sql'), 'utf8'));
  for (const file of sqlFiles(migrationsDir)) {
    try {
      await db.exec(readFileSync(join(migrationsDir, file), 'utf8'));
    } catch (err) {
      throw new Error(`Migration ${file} failed: ${(err as Error).message}`, { cause: err });
    }
  }
  await db.exec('create extension if not exists pgtap with schema extensions;');
  await db.exec('set search_path to public, extensions;');
  return db;
}

export interface TapResult {
  lines: string[];
  failures: string[];
  planned: number | null;
  ran: number;
}

/** Runs one pgTAP file and collects its TAP output lines. */
export async function runTapFile(db: PGlite, sql: string): Promise<TapResult> {
  const results = await db.exec(sql);
  const lines: string[] = [];
  for (const res of results) {
    for (const row of res.rows as Record<string, unknown>[]) {
      const first = Object.values(row)[0];
      if (typeof first === 'string') lines.push(...first.split('\n'));
    }
  }
  const plan = lines.find((l) => /^1\.\.\d+$/.test(l));
  const planned = plan ? Number(plan.slice(3)) : null;
  const ran = lines.filter((l) => /^(not )?ok \d+/.test(l)).length;
  const failures = lines.filter((l) => l.startsWith('not ok') || /^# Looks like/.test(l));
  return { lines, failures, planned, ran };
}
