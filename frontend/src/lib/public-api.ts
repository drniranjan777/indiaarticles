import { API_BASE } from './api';

export interface PublishedListItem {
  slug: string;
  headline: string;
  summary: string | null;
  category: string;
  categorySlug: string;
  publishedAt: string | null;
  readingTime: number | null;
  imageUrl: string | null;
  isMock?: boolean;
}

export interface HomeData {
  hero: PublishedListItem | null;
  featured: PublishedListItem[];
  breaking: Array<{ slug: string; headline: string }>;
  latest: PublishedListItem[];
  trending: PublishedListItem[];
  categories: Array<{ slug: string; name: string; items: PublishedListItem[] }>;
  generatedAt?: string;
}

const EMPTY_HOME: HomeData = {
  hero: null,
  featured: [],
  breaking: [],
  latest: [],
  trending: [],
  categories: [],
};

/** Aggregated homepage payload; tolerates an unreachable API (empty structures). */
export async function fetchHome(locale: string): Promise<HomeData> {
  try {
    const res = await fetch(`${API_BASE}/public/home?locale=${locale}`, { cache: 'no-store' });
    return res.ok ? ((await res.json()) as HomeData) : EMPTY_HOME;
  } catch {
    return EMPTY_HOME;
  }
}

export interface PublishedArticle {
  locale: string;
  slug: string;
  headline: string;
  summary: string | null;
  body: string | null;
  keyPoints: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  category: string;
  categorySlug: string;
  publishedAt: string | null;
  readingTime: number | null;
  imageUrl: string | null;
  imageAlt: string | null;
  sources: Array<{ url: string; publisher: string | null }>;
  canonical: string;
  alternates: Array<{ locale: string; path: string }>;
  structuredData: Record<string, unknown>;
}

export interface SitemapEntry {
  locale: string;
  slug: string;
  updatedAt: string;
}

/** All public fetches tolerate an unreachable API (return empty/null). */
export async function fetchPublishedList(
  locale: string,
  category?: string,
): Promise<PublishedListItem[]> {
  try {
    const qs = category ? `&category=${encodeURIComponent(category)}` : '';
    const res = await fetch(`${API_BASE}/public/articles?locale=${locale}${qs}`, {
      cache: 'no-store',
    });
    return res.ok ? ((await res.json()) as PublishedListItem[]) : [];
  } catch {
    return [];
  }
}

export async function fetchPublishedArticle(
  locale: string,
  slug: string,
): Promise<PublishedArticle | null> {
  try {
    const res = await fetch(`${API_BASE}/public/articles/${locale}/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    return res.ok ? ((await res.json()) as PublishedArticle) : null;
  } catch {
    return null;
  }
}

export async function fetchSitemap(): Promise<SitemapEntry[]> {
  try {
    const res = await fetch(`${API_BASE}/public/sitemap`, { cache: 'no-store' });
    return res.ok ? ((await res.json()) as SitemapEntry[]) : [];
  } catch {
    return [];
  }
}

export interface MarketRow {
  exchange: string;
  symbol: string;
  currency: string;
  close: number;
  change: number;
  change_pct: number;
  as_of: string;
  data_status: string;
  is_mock: boolean;
}

export interface MarketOverview {
  regions: Record<string, MarketRow[]>;
  disclaimer: string;
}

export async function fetchMarketOverview(): Promise<MarketOverview> {
  try {
    const res = await fetch(`${API_BASE}/markets/overview`, { cache: 'no-store' });
    return res.ok ? ((await res.json()) as MarketOverview) : { regions: {}, disclaimer: '' };
  } catch {
    return { regions: {}, disclaimer: '' };
  }
}
