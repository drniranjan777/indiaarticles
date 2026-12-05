import { getDictionary, isLocale, type Locale } from '@/lib/i18n';
import { categories } from '@/lib/categories';
import { fetchHome, fetchMarketOverview, type PublishedListItem } from '@/lib/public-api';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { BreakingTicker } from '@/components/home/BreakingTicker';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { FeaturedList } from '@/components/home/FeaturedList';
import { StockWidget } from '@/components/home/StockWidget';
import { CategoryHighlights } from '@/components/home/CategoryHighlights';
import { AnalysisSection } from '@/components/home/AnalysisSection';
import { TrendingList } from '@/components/home/TrendingList';
import { NewsletterBox } from '@/components/home/NewsletterBox';
import { ArticleCard, ArticleCardSkeleton } from '@/components/home/ArticleCard';

export const dynamic = 'force-dynamic';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const t = getDictionary(locale);

  const [home, overview] = await Promise.all([fetchHome(locale), fetchMarketOverview()]);

  const heroSlides = [home.hero, ...home.featured].filter(Boolean) as PublishedListItem[];
  const heroSlugs = new Set(heroSlides.map((s) => s.slug));
  const sideItems = home.latest.filter((a) => !heroSlugs.has(a.slug)).slice(0, 3);

  const group = (slug: string) => home.categories.find((c) => c.slug === slug)?.items ?? [];
  const analysisItem = group('stock-market-finance')[0] ?? null;
  const bottomSlugs = ['entertainment', 'lifestyle', 'science-environment'];
  const bottom = bottomSlugs.map((slug) => ({
    meta: categories.find((c) => c.slug === slug)!,
    item: group(slug)[0] as PublishedListItem | undefined,
  }));

  return (
    <div className="news-surface min-h-screen">
      <SiteHeader locale={locale} />
      <BreakingTicker
        locale={locale}
        label={t.sections.breaking}
        items={home.breaking}
        placeholder={t.placeholder}
      />

      <main id="main" className="mx-auto max-w-6xl px-4 py-6">
        {/* Row 1 — hero + featured + stock */}
        <section className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <HeroCarousel
              locale={locale}
              slides={heroSlides}
              minReadLabel={t.sections.minRead}
              placeholder={t.home.heroPlaceholder}
            />
          </div>
          <div className="lg:col-span-3">
            <FeaturedList items={sideItems} locale={locale} minReadLabel={t.sections.minRead} />
          </div>
          <div className="lg:col-span-3">
            <StockWidget
              locale={locale}
              overview={overview}
              latest={home.latest}
              labels={{
                title: t.sections.liveMarkets,
                latestNews: t.sections.latestNews,
                viewAll: t.sections.viewAll,
                demoData: t.home.demoData,
                unavailable: t.home.dataUnavailable,
                tabs: t.marketTabs as unknown as Record<string, string>,
              }}
            />
          </div>
        </section>

        {/* Row 2 — category highlights */}
        <CategoryHighlights
          home={home}
          locale={locale}
          viewAllLabel={t.sections.viewAll}
          minReadLabel={t.sections.minRead}
        />

        {/* Row 3 — analysis + trending */}
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AnalysisSection
              locale={locale}
              overview={overview}
              item={analysisItem}
              labels={{
                title: t.sections.analysis,
                tabs: [t.analysisTabs.technical, t.analysisTabs.topStocks, t.analysisTabs.sector, t.analysisTabs.ipo],
                marketClosed: t.home.marketClosed,
                supportResistance: t.home.supportResistance,
                readMore: t.home.readMore,
              }}
            />
          </div>
          <div>
            <TrendingList
              title={t.sections.trending}
              items={home.trending}
              locale={locale}
              viewAllLabel={t.sections.viewAll}
            />
          </div>
        </div>

        {/* Row 4 — more categories + newsletter */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-2">
            {bottom.map(({ meta, item }) =>
              item ? (
                <ArticleCard key={meta.slug} item={item} locale={locale} minReadLabel={t.sections.minRead} showBadge />
              ) : (
                <ArticleCardSkeleton key={meta.slug} />
              ),
            )}
          </div>
          <div>
            <NewsletterBox
              labels={{
                title: t.newsletterBox.title,
                sub: t.newsletterBox.sub,
                placeholder: t.newsletterBox.placeholder,
                cta: t.newsletterCta,
                trust: t.newsletterBox.trust,
              }}
            />
          </div>
        </div>
      </main>

      <SiteFooter locale={locale} />
    </div>
  );
}
