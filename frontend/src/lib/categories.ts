// Shell category list mirrors the backend seed. Per-locale display names are
// wired to the API in Phase 3; English names are shown in the Phase 1 shell.
export const categories: Array<{ slug: string; name: string }> = [
  { slug: 'india-news', name: 'India News' },
  { slug: 'world-news', name: 'World News' },
  { slug: 'technology-ai', name: 'Technology & AI' },
  { slug: 'business-economy', name: 'Business & Economy' },
  { slug: 'stock-market-finance', name: 'Stock Market & Finance' },
  { slug: 'entertainment', name: 'Entertainment' },
  { slug: 'sports', name: 'Sports' },
  { slug: 'lifestyle', name: 'Lifestyle' },
  { slug: 'science-environment', name: 'Science & Environment' },
  { slug: 'agriculture', name: 'Agriculture' },
];
