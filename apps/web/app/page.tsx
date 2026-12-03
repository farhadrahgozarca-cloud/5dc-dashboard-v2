import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from '@/lib/site';

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: SITE_NAME,
  description: SITE_DESCRIPTION,
  url: siteUrl(),
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  isAccessibleForFree: false,
};

export default function HomePage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <section className="w-full max-w-xl rounded-2xl border border-gold-500/30 bg-navy-900/80 p-10 text-center shadow-2xl">
        <p className="text-sm font-semibold tracking-widest text-gold-400 uppercase">5 Day Challenge</p>
        <h1 className="mt-3 text-3xl font-bold text-ink-100">Promo Dashboard</h1>
        <p className="mt-4 text-base leading-relaxed text-ink-300">
          The new dashboard is being built. Sign in will open here soon.
        </p>
        <p className="mt-8 text-xs text-ink-300/70">Private site. Partners and the Peter Sage team only.</p>
      </section>
    </main>
  );
}
