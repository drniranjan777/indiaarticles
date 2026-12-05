import Link from 'next/link';
import type { HomeData, PublishedListItem } from '@/lib/public-api';
import { categories, HOMEPAGE_RAIL_SLUGS } from '@/lib/categories';
import { Thumb, ChevronRight, MetaLine } from './ui';

export function CategoryHighlights({
  home,
  locale,
  viewAllLabel,
  minReadLabel,
}: {
  home: HomeData;
  locale: string;
  viewAllLabel: string;
  minReadLabel: string;
}) {
  const groups = new Map(home.categories.map((c) => [c.slug, c.items]));

  const cols = HOMEPAGE_RAIL_SLUGS.map((slug) => {
    const meta = categories.find((c) => c.slug === slug)!;
    const item: PublishedListItem | undefined = groups.get(slug)?.[0];
    return { meta, item };
  });

  return (
    <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {cols.map(({ meta, item }) => (
        <div key={meta.slug} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <div
            className="flex items-center justify-between px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white"
            style={{ backgroundColor: meta.color }}
          >
            <span>{meta.name}</span>
            <Link href={`/${locale}/category/${meta.slug}`} className="inline-flex items-center gap-0.5 opacity-90 hover:opacity-100">
              {viewAllLabel} <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          <Link href={item ? `/${locale}/article/${item.slug}` : `/${locale}/category/${meta.slug}`} className="block h-28 overflow-hidden">
            <Thumb imageUrl={item?.imageUrl} slug={meta.slug} alt={item?.headline} />
          </Link>
          <div className="p-3">
            {item ? (
              <>
                <Link href={`/${locale}/article/${item.slug}`}>
                  <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 hover:text-crimson">
                    {item.headline}
                  </h3>
                </Link>
                <MetaLine minutes={item.readingTime} label={minReadLabel} className="mt-2" />
              </>
            ) : (
              <div className="space-y-2">
                <div className="h-3 w-full rounded bg-gray-100" />
                <div className="h-3 w-2/3 rounded bg-gray-100" />
              </div>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
