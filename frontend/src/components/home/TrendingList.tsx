import Link from 'next/link';
import type { PublishedListItem } from '@/lib/public-api';
import { SectionHeading, Thumb } from './ui';

export function TrendingList({
  title,
  items,
  locale,
  viewAllLabel,
}: {
  title: string;
  items: PublishedListItem[];
  locale: string;
  viewAllLabel: string;
}) {
  const rows = items.slice(0, 5);
  const fill = Math.max(0, 5 - rows.length);
  return (
    <section>
      <SectionHeading title={title} color="#c8102e" viewAllHref={`/${locale}`} viewAllLabel={viewAllLabel} />
      <ol className="space-y-3 rounded-lg border border-gray-200 bg-white p-3">
        {rows.map((it, idx) => (
          <li key={it.slug} className="flex items-center gap-3 border-b border-gray-100 pb-3 last:border-0 last:pb-0">
            <span className="w-5 shrink-0 text-center font-serif text-xl font-bold text-crimson">{idx + 1}</span>
            <Link href={`/${locale}/article/${it.slug}`} className="relative h-12 w-16 shrink-0 overflow-hidden rounded">
              <Thumb imageUrl={it.imageUrl} slug={it.categorySlug} alt={it.headline} />
            </Link>
            <Link
              href={`/${locale}/article/${it.slug}`}
              className="line-clamp-2 text-sm font-semibold text-slate-800 hover:text-crimson"
            >
              {it.headline}
            </Link>
          </li>
        ))}
        {Array.from({ length: fill }).map((_, i) => (
          <li key={`s${i}`} className="flex items-center gap-3 border-b border-gray-100 pb-3 last:border-0 last:pb-0">
            <span className="w-5 shrink-0 text-center font-serif text-xl font-bold text-gray-300">{rows.length + i + 1}</span>
            <div className="h-12 w-16 shrink-0 rounded bg-gray-100" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-full rounded bg-gray-100" />
              <div className="h-3 w-1/2 rounded bg-gray-100" />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
