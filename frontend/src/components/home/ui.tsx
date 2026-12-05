import Link from 'next/link';
import { categoryColor } from '@/lib/categories';

/* ----------------------------- icons ----------------------------- */
export function ClockIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" />
    </svg>
  );
}
export function ChevronRight({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
      <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function ChevronLeft({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
      <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* --------------------------- category badge --------------------------- */
export function CategoryBadge({
  label,
  slug,
  className = '',
}: {
  label: string;
  slug?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-block rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white ${className}`}
      style={{ backgroundColor: categoryColor(slug) }}
    >
      {label}
    </span>
  );
}

/* ----------------------------- thumbnail ----------------------------- */
export function Thumb({
  imageUrl,
  slug,
  alt,
  className = '',
}: {
  imageUrl?: string | null;
  slug?: string;
  alt?: string;
  className?: string;
}) {
  if (imageUrl) {
    return <img src={imageUrl} alt={alt ?? ''} className={`h-full w-full object-cover ${className}`} loading="lazy" />;
  }
  const color = categoryColor(slug);
  return (
    <div
      className={`flex h-full w-full items-center justify-center ${className}`}
      style={{ background: `linear-gradient(135deg, ${color} 0%, #0f172a 130%)` }}
      aria-hidden
    >
      <span className="select-none text-xs font-semibold uppercase tracking-widest text-white/35">
        India Articles
      </span>
    </div>
  );
}

/* --------------------------- section heading --------------------------- */
export function SectionHeading({
  title,
  color = '#c8102e',
  viewAllHref,
  viewAllLabel,
}: {
  title: string;
  color?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
}) {
  return (
    <div className="mb-3 flex items-center justify-between border-b-2" style={{ borderColor: color }}>
      <h2
        className="inline-block px-3 py-1.5 text-sm font-bold uppercase tracking-wide text-white"
        style={{ backgroundColor: color }}
      >
        {title}
      </h2>
      {viewAllHref && (
        <Link
          href={viewAllHref}
          className="inline-flex items-center gap-1 pb-1 text-xs font-semibold text-slate-600 hover:text-crimson"
        >
          {viewAllLabel} <ChevronRight className="h-3 w-3" />
        </Link>
      )}
    </div>
  );
}

/* ------------------------------ meta line ------------------------------ */
export function MetaLine({
  minutes,
  label,
  className = '',
}: {
  minutes?: number | null;
  label: string;
  className?: string;
}) {
  if (!minutes) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-xs text-slate-500 ${className}`}>
      <ClockIcon /> {minutes} {label}
    </span>
  );
}
