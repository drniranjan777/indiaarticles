import type { PublishedListItem } from '@/lib/public-api';
import { SectionHeading } from './ui';
import { ArticleCard, ArticleCardSkeleton } from './ArticleCard';

export function CategoryRail({
  title,
  slug,
  color,
  items,
  locale,
  viewAllLabel,
  minReadLabel,
}: {
  title: string;
  slug: string;
  color: string;
  items: PublishedListItem[];
  locale: string;
  viewAllLabel: string;
  minReadLabel: string;
}) {
  const fill = Math.max(0, 4 - items.length);
  return (
    <section className="mb-8">
      <SectionHeading
        title={title}
        color={color}
        viewAllHref={`/${locale}/category/${slug}`}
        viewAllLabel={viewAllLabel}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.slice(0, 4).map((it) => (
          <ArticleCard key={it.slug} item={it} locale={locale} minReadLabel={minReadLabel} />
        ))}
        {Array.from({ length: fill }).map((_, i) => (
          <ArticleCardSkeleton key={`s${i}`} />
        ))}
      </div>
    </section>
  );
}
