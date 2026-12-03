// @ts-nocheck: Deno entry point. Logic lives in ../src and is tested with Vitest.
import { dbReceiverStore } from '../src/db.ts';
import { makeReceiver } from '../src/receiver.ts';
import { db } from './_runtime.ts';

Deno.serve(makeReceiver('zapier', { store: dbReceiverStore(db) }));
