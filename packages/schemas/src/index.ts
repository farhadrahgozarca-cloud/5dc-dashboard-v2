/**
 * @5dc/schemas: validation schemas shared by the web app and the Edge Functions.
 *
 * Zapier schemas follow the contract we define (brief section 8.4). GHL and Whop schemas are written
 * only after real sample payloads are saved in docs/payload-samples/ (we never guess field paths).
 */
export * from './fields.ts';
export * from './zapier.ts';

/** Turns a validation error into "path: message" lines, so the exact field is stored with the event. */
export function describeIssues(issues: readonly { path: readonly PropertyKey[]; message: string }[]): string {
  return issues
    .map((i) => `${i.path.length ? i.path.map(String).join('.') : '(body)'}: ${i.message}`)
    .join('; ');
}
