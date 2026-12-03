import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// postgres.js JSON-encodes a parameter typed as jsonb a second time. The local tests run on PGlite, which
// does not, so they cannot catch it. Every JSON parameter must be cast through text: $n::text::jsonb.
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(p);
    return e.name.endsWith('.ts') && !e.name.endsWith('.test.ts') ? [p] : [];
  });
}

describe('SQL parameters', () => {
  it('cast JSON parameters through text', () => {
    const offenders = sourceFiles(import.meta.dirname)
      .concat(sourceFiles(join(import.meta.dirname, '..', 'edge')))
      .flatMap((file) =>
        [...readFileSync(file, 'utf8').matchAll(/\$\d+::jsonb?\b/g)].map((m) => `${file}: ${m[0]}`),
      );
    expect(offenders).toEqual([]);
  });
});
