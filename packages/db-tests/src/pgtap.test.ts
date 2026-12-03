import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { freshDatabase, pgTapDir, runTapFile, sqlFiles } from './harness.ts';

let db: PGlite;

beforeAll(async () => {
  db = await freshDatabase();
});

afterAll(async () => {
  await db?.close();
});

describe('pgTAP database tests', () => {
  for (const file of sqlFiles(pgTapDir, '.test.sql')) {
    it(file, async () => {
      const result = await runTapFile(db, readFileSync(join(pgTapDir, file), 'utf8'));
      expect(result.failures, result.lines.join('\n')).toEqual([]);
      expect(result.planned, 'plan line').not.toBeNull();
      expect(result.ran).toBe(result.planned);
    });
  }
});
