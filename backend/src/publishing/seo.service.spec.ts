import { SeoService } from './seo.service';

const seo = new SeoService();

describe('SeoService', () => {
  it('builds slugs and canonical paths', () => {
    expect(seo.slug('Hello, World!')).toBe('hello-world');
    expect(seo.canonicalPath('hi', 'abc')).toBe('/hi/article/abc');
  });

  it('builds hreflang alternates', () => {
    expect(seo.hreflang({ en: 'a', hi: 'b' })).toEqual([
      { locale: 'en', path: '/en/article/a' },
      { locale: 'hi', path: '/hi/article/b' },
    ]);
  });

  it('builds NewsArticle structured data', () => {
    const sd = seo.structuredData({
      headline: 'H',
      description: 'D',
      locale: 'en',
      slug: 's',
      images: ['https://cdn.test/i.png'],
      datePublished: '2026-01-01T00:00:00.000Z',
      dateModified: '2026-01-02T00:00:00.000Z',
      sourceUrls: ['https://src.test/1'],
    });
    expect(sd['@type']).toBe('NewsArticle');
    expect(sd.inLanguage).toBe('en');
    expect(sd.mainEntityOfPage).toBe('/en/article/s');
    expect(sd.citation).toContain('https://src.test/1');
    expect(sd.image).toContain('https://cdn.test/i.png');
  });
});
