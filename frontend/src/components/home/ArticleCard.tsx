import Link from 'next/link';
import type { PublishedListItem } from '@/lib/public-api';
import { CategoryBadge, Thumb, MetaLine } from './ui';

export function ArticleCard({
  item,
  locale,
  minReadLabel,
  showBadge = false,
}: {
  item: PublishedListItem;
  locale: string;
  minReadLabel: string;
  showBadge?: boolean;
}) {
  return (
    <article className="group overflow-hidden rounded-lg border border-gray-200 bg-white">
      <Link href={`/${locale}/article/${item.slug}`} className="relative block h-28 overflow-hidden">
        <Thumb imageUrl={item.imageUrl} slug={item.categorySlug} alt={item.headline} />
        {showBadge && (
          <span className="absolute left-2 top-2">
            <CategoryBadge label={item.category} slug={item.categorySlug} />
          </span>
        )}
      </Link>
      <div className="p-3">
        <Link href={`/${locale}/article/${item.slug}`}>
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 group-hover:text-crimson">
            {item.headline}
          </h3>
        </Link>
        <MetaLine minutes={item.readingTime} label={minReadLabel} className="mt-2" />
      </div>
    </article>
  );
}

export function ArticleCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <div className="h-28 bg-gray-100" />
      <div className="space-y-2 p-3">
        <div className="h-3 w-full rounded bg-gray-100" />
        <div className="h-3 w-2/3 rounded bg-gray-100" />
        <div className="h-2.5 w-16 rounded bg-gray-100" />
      </div>
    </div>
  );
}
