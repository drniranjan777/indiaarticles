import { PublicContentService } from './public-content.service';

function row(slug: string, catSlug: string, catName: string, isMock = false) {
  return {
    slug,
    headline: `Headline ${slug}`,
    summary: `Summary ${slug}`,
    article: {
      publishedAt: new Date('2026-01-01T00:00:00Z'),
      readingTime: 3,
      isMock,
      category: { name: catName, slug: catSlug },
      featuredImage: { url: `https://img/${slug}.jpg` },
    },
  };
}

describe('PublicContentService.home', () => {
  function serviceWith(rows: ReturnType<typeof row>[]) {
    const prisma = {
      articleTranslation: { findMany: jest.fn().mockResolvedValue(rows) },
    } as unknown as ConstructorParameters<typeof PublicContentService>[0];
    return new PublicContentService(prisma);
  }

  it('aggregates hero, featured, breaking and groups up to 4 per category', async () => {
    const rows = [
      row('a', 'india-news', 'India News'),
      row('b', 'world-news', 'World News'),
      row('c', 'india-news', 'India News'),
      row('d', 'india-news', 'India News'),
      row('e', 'india-news', 'India News'),
      row('f', 'india-news', 'India News'), // 5th india item — must be dropped from the rail
    ];
    const home = await serviceWith(rows).home('en');

    expect(home.hero?.slug).toBe('a');
    expect(home.featured.map((i) => i.slug)).toEqual(['b', 'c', 'd']);
    expect(home.breaking).toHaveLength(6);
    expect(home.breaking[0]).toEqual({ slug: 'a', headline: 'Headline a' });

    const india = home.categories.find((c) => c.slug === 'india-news');
    expect(india?.name).toBe('India News');
    expect(india?.items).toHaveLength(4); // capped at 4
    expect(home.categories.find((c) => c.slug === 'world-news')?.items).toHaveLength(1);
  });

  it('carries the isMock flag through so the UI can label non-live content', async () => {
    const home = await serviceWith([row('m', 'sports', 'Sports', true)]).home('en');
    expect(home.hero?.isMock).toBe(true);
  });

  it('returns empty structures when there is no published content', async () => {
    const home = await serviceWith([]).home('en');
    expect(home.hero).toBeNull();
    expect(home.featured).toEqual([]);
    expect(home.categories).toEqual([]);
  });
});
