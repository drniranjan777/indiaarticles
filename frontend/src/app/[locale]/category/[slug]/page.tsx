import { notFound } from 'next/navigation';
import { getDictionary, isLocale, type Locale } from '@/lib/i18n';
import { categories, categoryColor } from '@/lib/categories';
import { fetchPublishedList } from '@/lib/public-api';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ArticleCard, ArticleCardSkeleton } from '@/components/home/ArticleCard';

export const dynamic = 'force-dynamic';

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const t = getDictionary(locale);
  const meta = categories.find((c) => c.slug === slug);
  if (!meta) notFound();

  const items = await fetchPublishedList(locale, slug);

  return (
    <div className="news-surface min-h-screen">
      <SiteHeader locale={locale} />
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 border-b-2" style={{ borderColor: categoryColor(slug) }}>
          <h1
            className="inline-block px-4 py-2 text-lg font-bold uppercase tracking-wide text-white"
            style={{ backgroundColor: categoryColor(slug) }}
          >
            {meta.name}
          </h1>
        </div>

        {items.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ArticleCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((it) => (
              <ArticleCard key={it.slug} item={it} locale={locale} minReadLabel={t.sections.minRead} />
            ))}
          </div>
        )}

        {items.length === 0 && (
          <p className="mt-6 text-center text-sm text-slate-500">{t.placeholder}</p>
        )}
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
