// Builds docs/DATA_DICTIONARY.md from the comments in the database.
// It applies every migration to an in-memory Postgres, so it needs no network and no Docker.
// Run: pnpm --filter @5dc/db-tests gen:dictionary   (CI fails if the file is out of date)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { freshDatabase, repoRoot } from './harness.ts';

const SCHEMAS = ['ingest', 'config', 'core', 'derived', 'ads', 'app', 'ops', 'api'];

const db = await freshDatabase();

const schemaRows = await db.query<{ name: string; description: string | null }>(
  `select n.nspname as name, obj_description(n.oid, 'pg_namespace') as description
   from pg_namespace n where n.nspname = any($1) order by array_position($1, n.nspname::text)`,
  [SCHEMAS],
);

const enumRows = await db.query<{
  schema: string;
  name: string;
  description: string | null;
  labels: string[];
}>(
  `select n.nspname as schema, t.typname as name, obj_description(t.oid, 'pg_type') as description,
          array_agg(e.enumlabel order by e.enumsortorder) as labels
   from pg_type t join pg_namespace n on n.oid = t.typnamespace join pg_enum e on e.enumtypid = t.oid
   where n.nspname = any($1)
   group by n.nspname, t.typname, t.oid
   order by array_position($1, n.nspname::text), t.typname`,
  [SCHEMAS],
);

const tableRows = await db.query<{ schema: string; name: string; kind: string; description: string | null }>(
  `select n.nspname as schema, c.relname as name, case c.relkind when 'v' then 'view' else 'table' end as kind,
          obj_description(c.oid, 'pg_class') as description
   from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = any($1) and c.relkind in ('r', 'p', 'v')
   order by array_position($1, n.nspname::text), c.relname`,
  [SCHEMAS],
);

const columnRows = await db.query<{
  schema: string;
  table: string;
  name: string;
  type: string;
  nullable: boolean;
  description: string | null;
}>(
  `select n.nspname as schema, c.relname as table, a.attname as name,
          format_type(a.atttypid, a.atttypmod) as type, not a.attnotnull as nullable,
          col_description(c.oid, a.attnum) as description
   from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = any($1) and c.relkind in ('r', 'p', 'v') and a.attnum > 0 and not a.attisdropped
   order by n.nspname, c.relname, a.attnum`,
  [SCHEMAS],
);

await db.close();

const cell = (s: string | null) => (s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const out: string[] = [];
out.push('# Data dictionary', '');
out.push(
  'Generated from the database comments by `pnpm --filter @5dc/db-tests gen:dictionary`. Do not edit by hand.',
);
out.push('Change a comment in a migration, then run the command again.', '');
out.push('## Schemas', '', '| Schema | What it holds |', '| --- | --- |');
for (const s of schemaRows.rows) out.push(`| \`${s.name}\` | ${cell(s.description)} |`);
out.push('', '## Enum types', '', '| Type | Values | Meaning |', '| --- | --- | --- |');
for (const e of enumRows.rows) {
  out.push(
    `| \`${e.schema}.${e.name}\` | ${e.labels.map((l) => `\`${l}\``).join(', ')} | ${cell(e.description)} |`,
  );
}
for (const schema of SCHEMAS) {
  const tables = tableRows.rows.filter((t) => t.schema === schema);
  if (tables.length === 0) continue;
  out.push('', `## Schema \`${schema}\``);
  for (const t of tables) {
    out.push(
      '',
      `### \`${t.schema}.${t.name}\`${t.kind === 'view' ? ' (view)' : ''}`,
      '',
      cell(t.description),
      '',
    );
    out.push('| Column | Type | Empty allowed | Meaning |', '| --- | --- | --- | --- |');
    for (const c of columnRows.rows.filter((x) => x.schema === t.schema && x.table === t.name)) {
      out.push(`| \`${c.name}\` | \`${c.type}\` | ${c.nullable ? 'yes' : 'no'} | ${cell(c.description)} |`);
    }
  }
}
out.push('');

const target = join(repoRoot, 'docs', 'DATA_DICTIONARY.md');
writeFileSync(target, out.join('\n'));
console.log(
  `Wrote ${target}: ${tableRows.rows.length} tables and views, ${enumRows.rows.length} enum types.`,
);
