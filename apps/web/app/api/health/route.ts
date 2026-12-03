import { connection } from 'next/server';

// Liveness check for uptime monitors. Always runs at request time, never cached.
// It returns no secrets and does not touch the database. A deeper check comes in Phase 7.
export async function GET() {
  await connection();
  return Response.json(
    {
      status: 'ok',
      service: 'web',
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local',
      time: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
