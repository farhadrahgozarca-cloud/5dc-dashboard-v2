/**
 * @5dc/engine: the business rules of the 5DC dashboard.
 *
 * Phase 0 holds only the small text helpers every other rule depends on.
 * The full port of the legacy engine (buildModel, summarize, leaderboard,
 * flashBonus, payout, ...) arrives in Phase 3.
 */
export * from './normalize.ts';
export * from './time.ts';
