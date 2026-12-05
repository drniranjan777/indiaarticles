import Link from 'next/link';
import { getDictionary, type Locale } from '@/lib/i18n';
import { categories } from '@/lib/categories';

function Col({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">{title}</h4>
      <ul className="space-y-2 text-sm text-slate-400">{children}</ul>
    </div>
  );
}

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const base = `/${locale}`;
  const link = 'transition-colors hover:text-white';

  return (
    <footer className="mt-12 bg-ink text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-1">
            <p className="text-xl font-extrabold text-white">
              India <span className="text-crimson-light">Articles</span>
            </p>
            <p className="mt-1 text-xs uppercase tracking-widest text-slate-500">{t.tagline}</p>
            <p className="mt-4 text-sm text-slate-400">{t.footer.desc}</p>
          </div>

          <Col title={t.footer.quickLinks}>
            <li><Link href={base} className={link}>{t.nav.home}</Link></li>
            <li><a href="#" className={link}>{t.utility.about}</a></li>
            <li><a href="#" className={link}>{t.utility.contact}</a></li>
            <li><a href="#" className={link}>{t.footer.privacy}</a></li>
            <li><a href="#" className={link}>{t.footer.terms}</a></li>
            <li><a href="#" className={link}>{t.footer.editorial}</a></li>
          </Col>

          <Col title={t.footer.categories}>
            {categories.slice(0, 6).map((c) => (
              <li key={c.slug}>
                <Link href={`${base}/category/${c.slug}`} className={link}>{c.name}</Link>
              </li>
            ))}
          </Col>

          <Col title={t.footer.markets}>
            <li><Link href={`${base}/markets`} className={link}>{t.footer.liveUpdates}</Link></li>
            <li><Link href={`${base}/markets`} className={link}>{t.footer.realtime}</Link></li>
            <li><Link href={`${base}/category/stock-market-finance`} className={link}>{t.sections.analysis}</Link></li>
            <li><Link href={`${base}/category/business-economy`} className={link}>Business</Link></li>
          </Col>

          {/* Market data CTA */}
          <div>
            <h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">{t.footer.marketData}</h4>
            <ul className="space-y-1 text-sm text-slate-400">
              <li>{t.footer.liveUpdates}</li>
              <li>{t.footer.realtime}</li>
              <li>{t.footer.expert}</li>
            </ul>
            <Link
              href={`${base}/markets`}
              className="mt-3 inline-block rounded bg-crimson px-3 py-1.5 text-xs font-semibold text-white hover:bg-crimson-light"
            >
              {t.footer.exploreMarkets} →
            </Link>
          </div>
        </div>

        <p className="mt-8 border-t border-white/10 pt-4 text-xs text-slate-500">
          AI-assisted content. News is researched with AI web-search grounding and
          source-attributed. Financial figures come from licensed providers with timestamps and
          risk disclaimers; sample or demo figures are labelled and never presented as live.
        </p>
      </div>

      <div className="border-t border-white/10 bg-black/30">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-400 md:flex-row">
          <span>© {new Date().getFullYear()} India Articles. {t.footer.rights}</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a href="#" className={link}>{t.footer.disclaimer}</a>
            <a href="#" className={link}>{t.footer.aiDisclosure}</a>
            <a href="#" className={link}>{t.footer.financialDisclaimer}</a>
            <Link href={`${base}/sitemap.xml`} className={link}>{t.utility.sitemap}</Link>
          </div>
          <span>
            Made with <span className="text-crimson-light">♥</span> {t.footer.madeWith}
          </span>
        </div>
      </div>
    </footer>
  );
}
