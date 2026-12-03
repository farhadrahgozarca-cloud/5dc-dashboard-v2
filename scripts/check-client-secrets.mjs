// Fails the build if a server secret could reach the browser.
// 1. Source check: client components ("use client") must not read non public env vars.
// 2. Bundle check: built browser chunks must not contain secret names or JWT shaped strings
//    that look like a service role key.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOT = process.cwd();
const SECRET_NAMES = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'SENTRY_AUTH_TOKEN',
  'GHL_WEBHOOK_SECRET',
  'WHOP_WEBHOOK_SECRET',
  'ZAPIER_WEBHOOK_SECRET',
];
const problems = [];

function walk(dir, exts, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name.startsWith('.turbo')) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, exts, out);
    else if (exts.includes(extname(name))) out.push(p);
  }
  return out;
}

// 1. Source check
for (const file of walk(join(ROOT, 'apps/web'), ['.ts', '.tsx', '.js', '.jsx', '.mjs'])) {
  const text = readFileSync(file, 'utf8');
  if (!/^\s*['"]use client['"]/m.test(text)) continue;
  const envReads = text.match(/process\.env\.([A-Z0-9_]+)/g) ?? [];
  for (const read of envReads) {
    const name = read.replace('process.env.', '');
    if (!name.startsWith('NEXT_PUBLIC_') && name !== 'NODE_ENV') {
      problems.push(`${file}: client component reads server env var ${name}`);
    }
  }
}

// 2. Bundle check (only when a build exists)
const staticDir = join(ROOT, 'apps/web/.next/static');
if (existsSync(staticDir)) {
  for (const file of walk(staticDir, ['.js'])) {
    const text = readFileSync(file, 'utf8');
    for (const name of SECRET_NAMES) {
      if (text.includes(name)) problems.push(`${file}: browser bundle mentions ${name}`);
    }
    if (/"role"\s*:\s*"service_role"/.test(text) || /c2VydmljZV9yb2xl/.test(text)) {
      problems.push(`${file}: browser bundle contains a service_role token`);
    }
  }
} else {
  console.log('No web build found. Skipped the bundle check. Run it after `pnpm build`.');
}

if (problems.length) {
  console.error('Client secret check failed:\n' + problems.map((p) => `  ${p}`).join('\n'));
  process.exit(1);
}
console.log('Client secret check passed.');
