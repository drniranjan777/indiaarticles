import Link from 'next/link';
import type { PublishedListItem } from '@/lib/public-api';
import { CategoryBadge, Thumb, MetaLine } from './ui';

function Card({ item, locale, minReadLabel }: { item: PublishedListItem; locale: string; minReadLabel: string }) {
  return (
    <article className="flex gap-3 border-b border-gray-100 pb-3 last:border-0">
      <Link
        href={`/${locale}/article/${item.slug}`}
        className="relative h-16 w-24 shrink-0 overflow-hidden rounded"
      >
        <Thumb imageUrl={item.imageUrl} slug={item.categorySlug} alt={item.headline} />
      </Link>
      <div className="min-w-0">
        <CategoryBadge label={item.category} slug={item.categorySlug} />
        <Link href={`/${locale}/article/${item.slug}`}>
          <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-slate-900 hover:text-crimson">
            {item.headline}
          </h3>
        </Link>
        <MetaLine minutes={item.readingTime} label={minReadLabel} className="mt-1" />
      </div>
    </article>
  );
}

function Skeleton() {
  return (
    <div className="flex gap-3 border-b border-gray-100 pb-3 last:border-0">
      <div className="h-16 w-24 shrink-0 rounded bg-gray-100" />
      <div className="flex-1 space-y-2 pt-1">
        <div className="h-2.5 w-16 rounded bg-gray-100" />
        <div className="h-3 w-full rounded bg-gray-100" />
        <div className="h-3 w-2/3 rounded bg-gray-100" />
      </div>
    </div>
  );
}

export function FeaturedList({
  items,
  locale,
  minReadLabel,
}: {
  items: PublishedListItem[];
  locale: string;
  minReadLabel: string;
}) {
  const fill = Math.max(0, 3 - items.length);
  return (
    <div className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
      {items.slice(0, 3).map((it) => (
        <Card key={it.slug} item={it} locale={locale} minReadLabel={minReadLabel} />
      ))}
      {Array.from({ length: fill }).map((_, i) => (
        <Skeleton key={`s${i}`} />
      ))}
    </div>
  );
}
