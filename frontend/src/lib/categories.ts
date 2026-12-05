// Category catalogue mirrors the backend seed. `color` is used for section
// header bars and badges (applied via inline style so Tailwind purge keeps it).
export interface Category {
  slug: string;
  name: string;
  color: string;
}

export const categories: Category[] = [
  { slug: 'india-news', name: 'India', color: '#1e3a8a' },
  { slug: 'world-news', name: 'World', color: '#2563eb' },
  { slug: 'business-economy', name: 'Business', color: '#15803d' },
  { slug: 'technology-ai', name: 'Technology', color: '#4f46e5' },
  { slug: 'stock-market-finance', name: 'Stock Market', color: '#059669' },
  { slug: 'entertainment', name: 'Entertainment', color: '#c026d3' },
  { slug: 'sports', name: 'Sports', color: '#ea580c' },
  { slug: 'lifestyle', name: 'Lifestyle', color: '#0d9488' },
  { slug: 'science-environment', name: 'Science', color: '#0e7490' },
  { slug: 'agriculture', name: 'Agriculture', color: '#65a30d' },
];

const bySlug = new Map(categories.map((c) => [c.slug, c]));

export function categoryColor(slug: string | undefined): string {
  return (slug && bySlug.get(slug)?.color) || '#c8102e';
}

export function categoryName(slug: string | undefined): string {
  return (slug && bySlug.get(slug)?.name) || 'News';
}

/** Primary items shown in the red nav bar (in order). The rest fall under "More". */
export const PRIMARY_NAV_SLUGS = [
  'india-news',
  'world-news',
  'business-economy',
  'technology-ai',
  'stock-market-finance',
  'entertainment',
  'sports',
  'lifestyle',
  'science-environment',
];

export const primaryNav = categories.filter((c) => PRIMARY_NAV_SLUGS.includes(c.slug));
export const moreNav = categories.filter((c) => !PRIMARY_NAV_SLUGS.includes(c.slug));

/** Category rails shown on the homepage, in display order. */
export const HOMEPAGE_RAIL_SLUGS = [
  'india-news',
  'world-news',
  'business-economy',
  'sports',
  'science-environment',
];
