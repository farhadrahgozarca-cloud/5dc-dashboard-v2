/** Typed errors with stable codes. One mapper turns them into responses, and never shows a stack trace. */

export type ErrorCode =
  | 'E_METHOD'
  | 'E_TOO_LARGE'
  | 'E_NOT_JSON'
  | 'E_VALIDATION'
  | 'E_SIGNATURE'
  | 'E_RATE_LIMIT'
  | 'E_NOT_CONFIGURED'
  | 'E_DB_UNAVAILABLE'
  | 'E_INTERNAL';

const STATUS: Record<ErrorCode, number> = {
  E_METHOD: 405,
  E_TOO_LARGE: 413,
  E_NOT_JSON: 400,
  E_VALIDATION: 400,
  E_SIGNATURE: 401,
  E_RATE_LIMIT: 429,
  E_NOT_CONFIGURED: 503,
  E_DB_UNAVAILABLE: 503,
  E_INTERNAL: 500,
};

export class IngestError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  /** Safe to show the sender. Never holds personal data or secrets. */
  readonly publicMessage: string;

  constructor(code: ErrorCode, publicMessage: string, options?: { cause?: unknown }) {
    super(publicMessage, options);
    this.name = 'IngestError';
    this.code = code;
    this.status = STATUS[code];
    this.publicMessage = publicMessage;
  }
}

/** A processing error that retrying cannot fix, such as a payload that fails validation. */
export class PermanentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermanentError';
  }
}

export function toIngestError(err: unknown): IngestError {
  if (err instanceof IngestError) return err;
  if (looksLikeDbOutage(err))
    return new IngestError('E_DB_UNAVAILABLE', 'Database unavailable. Please retry.', { cause: err });
  return new IngestError('E_INTERNAL', 'Internal error.', { cause: err });
}

/** Connection failures and timeouts. The sender should retry these. */
export function looksLikeDbOutage(err: unknown): boolean {
  const e = err as { code?: unknown; message?: unknown } | null;
  const code = typeof e?.code === 'string' ? e.code : '';
  const msg = typeof e?.message === 'string' ? e.message : '';
  return (
    /^(08|53|57P0)/.test(code) ||
    [
      'ECONNREFUSED',
      'ECONNRESET',
      'ETIMEDOUT',
      'CONNECT_TIMEOUT',
      'CONNECTION_CLOSED',
      'CONNECTION_ENDED',
    ].includes(code) ||
    /connect|timeout|terminat/i.test(msg)
  );
}
