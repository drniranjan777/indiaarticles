import type { MetadataRoute } from 'next';
import { fetchSitemap } from '@/lib/public-api';

export const dynamic = 'force-dynamic';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await fetchSitemap();
  return entries.map((e) => ({
    url: `${SITE_URL}/${e.locale}/article/${e.slug}`,
    lastModified: e.updatedAt,
  }));
}
