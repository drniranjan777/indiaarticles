import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchPublishedArticle } from '@/lib/public-api';
import { isLocale, type Locale } from '@/lib/i18n';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const article = await fetchPublishedArticle(locale, slug);
  if (!article) {
    return { title: 'Not found — India Articles' };
  }
  const languages = Object.fromEntries(article.alternates.map((a) => [a.locale, a.path]));
  return {
    title: article.seoTitle ?? article.headline,
    description: article.seoDescription ?? article.summary ?? undefined,
    alternates: { canonical: article.canonical, languages },
    openGraph: {
      title: article.headline,
      description: article.summary ?? '',
      type: 'article',
      images: article.imageUrl ? [article.imageUrl] : [],
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const article = await fetchPublishedArticle(locale, slug);
  if (!article) {
    notFound();
  }

  return (
    <>
      <SiteHeader locale={locale} />
      <main id="main" className="mx-auto max-w-3xl px-4 py-8">
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(article.structuredData) }}
        />

        <p className="text-sm font-medium text-brand">{article.category}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{article.headline}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-500">
          {article.publishedAt && (
            <time dateTime={article.publishedAt}>
              {new Date(article.publishedAt).toLocaleDateString()}
            </time>
          )}
          {article.readingTime && <span>{article.readingTime} min read</span>}
        </div>

        {article.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.imageUrl}
            alt={article.imageAlt ?? article.headline}
            className="mt-6 w-full rounded-lg border border-gray-200 dark:border-gray-800"
          />
        )}

        {article.summary && (
          <p className="mt-6 text-lg text-gray-600 dark:text-gray-400">{article.summary}</p>
        )}

        {article.keyPoints.length > 0 && (
          <ul className="mt-6 list-disc space-y-1 rounded-lg border border-gray-200 p-4 pl-8 text-sm dark:border-gray-800">
            {article.keyPoints.map((kp, i) => (
              <li key={i}>{kp}</li>
            ))}
          </ul>
        )}

        {article.body && (
          <div className="mt-6 whitespace-pre-wrap leading-relaxed">{article.body}</div>
        )}

        <section className="mt-10 border-t border-gray-200 pt-6 dark:border-gray-800">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
            Sources
          </h2>
          <ul className="space-y-1 text-sm">
            {article.sources.map((s, i) => (
              <li key={i}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-brand hover:underline"
                >
                  {s.publisher || s.url}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-gray-400">
            AI-assisted article. Facts are attributed to the cited sources above.
          </p>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
