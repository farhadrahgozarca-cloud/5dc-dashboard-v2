// Deno runtime glue shared by the Edge Functions. Bundled into each function by scripts/build-functions.mjs.
// @ts-nocheck: this file runs only in Deno (Supabase Edge Runtime), not in the Node typecheck.
import postgres from 'npm:postgres@3.4.7';
import { postgresJsDb } from '../src/db.ts';

const url = Deno.env.get('SUPABASE_DB_URL');
if (!url) throw new Error('SUPABASE_DB_URL is not set');

// One small pool per isolate. prepare:false works with the transaction pooler too.
const sql = postgres(url, { prepare: false, max: 3, idle_timeout: 20, connect_timeout: 5 });

export const db = postgresJsDb(sql);
