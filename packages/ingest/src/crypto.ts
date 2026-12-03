/** Hashing and signature checks with Web Crypto only, so the same code runs in Node and Deno. */

const enc = new TextEncoder();

function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === 'string' ? enc.encode(data) : data;
  return hex(await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>));
}

/** Compares two strings in time that does not depend on where they differ. */
export function timingSafeEqual(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  const len = Math.max(x.length, y.length);
  let diff = x.length ^ y.length;
  for (let i = 0; i < len; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export function base64Encode(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

export function base64Decode(text: string): Uint8Array | null {
  try {
    return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmacSha256Base64(key: Uint8Array, message: string): Promise<string> {
  const k = await crypto.subtle.importKey(
    'raw',
    key as Uint8Array<ArrayBuffer>,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return base64Encode(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(message))));
}

/**
 * Signing keys for a Standard Webhooks secret. A "whsec_" secret holds the key in base64. Whop secrets
 * ("ws_...") are used as raw text: Whop's own SDK base64 encodes the text before handing it to the
 * standardwebhooks library, which decodes it again, so the key is the text itself.
 */
export function signingKeys(secret: string): Uint8Array[] {
  if (secret.startsWith('whsec_')) {
    const k = base64Decode(secret.slice(6));
    return k ? [k] : [];
  }
  return [enc.encode(secret)];
}

export type SignatureResult = 'ok' | 'missing_headers' | 'old_timestamp' | 'bad_signature';

/**
 * Standard Webhooks check (https://www.standardwebhooks.com): HMAC SHA-256 over "{id}.{timestamp}.{body}",
 * header "webhook-signature" holds space separated "v1,<base64>" entries. Timestamps more than
 * `toleranceSeconds` away from now are refused (replay protection).
 */
export async function verifyStandardWebhook(input: {
  id: string | null;
  timestamp: string | null;
  signatureHeader: string | null;
  body: string;
  secrets: readonly string[];
  nowSeconds: number;
  toleranceSeconds?: number;
}): Promise<SignatureResult> {
  const { id, timestamp, signatureHeader, body, secrets, nowSeconds } = input;
  if (!id || !timestamp || !signatureHeader) return 'missing_headers';
  if (!/^\d{1,12}$/.test(timestamp)) return 'old_timestamp';
  if (Math.abs(nowSeconds - Number(timestamp)) > (input.toleranceSeconds ?? 300)) return 'old_timestamp';

  const given = signatureHeader
    .split(' ')
    .map((p) => p.trim())
    .filter((p) => p.startsWith('v1,'))
    .map((p) => p.slice(3));
  if (!given.length) return 'bad_signature';

  const message = `${id}.${timestamp}.${body}`;
  let ok = false;
  for (const secret of secrets) {
    for (const key of signingKeys(secret)) {
      const expected = await hmacSha256Base64(key, message);
      for (const g of given) if (timingSafeEqual(g, expected)) ok = true;
    }
  }
  return ok ? 'ok' : 'bad_signature';
}

/** Signs like a Standard Webhooks sender. Used by tests and the smoke test script. */
export async function signStandardWebhook(
  secret: string,
  id: string,
  timestamp: string,
  body: string,
): Promise<string> {
  const key = signingKeys(secret)[0];
  if (!key) throw new Error('Unusable secret');
  return `v1,${await hmacSha256Base64(key, `${id}.${timestamp}.${body}`)}`;
}
