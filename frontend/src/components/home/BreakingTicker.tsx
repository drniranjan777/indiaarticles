import Link from 'next/link';

export function BreakingTicker({
  locale,
  label,
  items,
  placeholder,
}: {
  locale: string;
  label: string;
  items: Array<{ slug: string; headline: string }>;
  placeholder: string;
}) {
  const hasItems = items.length > 0;
  const Row = () => (
    <div className="flex shrink-0 items-center">
      {hasItems ? (
        items.map((it, i) => (
          <span key={`${it.slug}-${i}`} className="flex items-center">
            <Link
              href={`/${locale}/article/${it.slug}`}
              className="px-6 text-sm text-slate-700 hover:text-crimson"
            >
              {it.headline}
            </Link>
            <span className="text-crimson" aria-hidden>|</span>
          </span>
        ))
      ) : (
        <span className="px-6 text-sm text-slate-500">{placeholder}</span>
      )}
    </div>
  );

  return (
    <div className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center overflow-hidden px-4">
        <span className="z-10 -ml-4 flex items-center gap-1.5 self-stretch bg-crimson px-4 py-2 text-xs font-bold uppercase tracking-wide text-white">
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M13 2L3 14h7l-1 8 11-13h-8z" />
          </svg>
          {label}
        </span>
        <div className="relative flex-1 overflow-hidden py-2">
          {hasItems ? (
            <div className="flex w-max animate-marquee whitespace-nowrap">
              <Row />
              <Row />
            </div>
          ) : (
            <Row />
          )}
        </div>
      </div>
    </div>
  );
}
