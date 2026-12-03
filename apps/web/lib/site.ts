// Public site settings. Only NEXT_PUBLIC_ values belong here: this file can reach the browser.
export const SITE_NAME = '5DC Promo Dashboard';
export const SITE_DESCRIPTION =
  'Private results dashboard for the Peter Sage 5 Day Mastering Manifestation Challenge partners.';

export function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) return fromEnv;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return 'http://localhost:3000';
}
