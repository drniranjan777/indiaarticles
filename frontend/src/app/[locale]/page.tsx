import Link from 'next/link';
import { getDictionary, isLocale, type Locale } from '@/lib/i18n';
import { categories } from '@/lib/categories';
import { fetchPublishedList } from '@/lib/public-api';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const t = getDictionary(locale);
  const latest = await fetchPublishedList(locale);

  return (
    <>
      <SiteHeader locale={locale} />

      {/* Breaking strip */}
      <div className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 text-sm">
          <span className="rounded bg-red-600 px-2 py-0.5 font-semibold text-white">
            {t.sections.breaking}
          </span>
          <span className="truncate text-gray-600 dark:text-gray-400">{t.placeholder}</span>
        </div>
      </div>

      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        <section className="mb-10">
          <h1 className="text-3xl font-bold tracking-tight">{t.siteName}</h1>
          <p className="mt-2 max-w-2xl text-gray-600 dark:text-gray-400">{t.tagline}</p>
        </section>

        <section className="mb-10">
          <h2 className="mb-4 text-xl font-semibold">{t.sections.topStories}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <article
                key={i}
                className="rounded-lg border border-gray-200 p-4 dark:border-gray-800"
              >
                <div className="mb-3 h-32 rounded bg-gray-100 dark:bg-gray-800" />
                <div className="h-4 w-3/4 rounded bg-gray-100 dark:bg-gray-800" />
                <p className="mt-3 text-xs text-gray-400">{t.placeholder}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <h2 className="mb-4 text-xl font-semibold">{t.sections.categories}</h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/${locale}/category/${c.slug}`}
                className="rounded-full border border-gray-200 px-3 py-1 text-sm hover:border-brand hover:text-brand dark:border-gray-800"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>

        <div className="grid gap-8 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <h2 className="mb-4 text-xl font-semibold">{t.sections.latest}</h2>
            {latest.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-gray-700">
                {t.placeholder}
              </p>
            ) : (
              <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                {latest.map((a) => (
                  <li key={a.slug} className="py-3">
                    <Link
                      href={`/${locale}/article/${a.slug}`}
                      className="font-medium hover:text-brand"
                    >
                      {a.headline}
                    </Link>
                    <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                      <span>{a.category}</span>
                      {a.readingTime && <span>· {a.readingTime} min</span>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside>
            <h2 className="mb-4 text-xl font-semibold">{t.sections.marketOverview}</h2>
            <div className="rounded-lg border border-gray-200 p-4 text-sm text-gray-500 dark:border-gray-800">
              {t.placeholder}
            </div>

            <div className="mt-6 rounded-lg border border-gray-200 p-4 dark:border-gray-800">
              <h3 className="font-semibold">{t.sections.newsletter}</h3>
              <form className="mt-3 flex gap-2">
                <input
                  type="email"
                  placeholder="you@example.com"
                  className="w-full rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-700 dark:bg-gray-900"
                  aria-label="Email"
                />
                <button
                  type="submit"
                  className="rounded bg-brand px-3 py-1 text-sm font-medium text-white hover:bg-brand-dark"
                >
                  {t.newsletterCta}
                </button>
              </form>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter locale={locale} />
    </>
  );
}
