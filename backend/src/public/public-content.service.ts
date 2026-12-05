import { Injectable, NotFoundException } from '@nestjs/common';
import { Locale } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SeoService } from '../publishing/seo.service';

@Injectable()
export class PublicContentService {
  private readonly seo = new SeoService();

  constructor(private readonly prisma: PrismaService) {}

  /** Shared shape for list/home cards. */
  private mapItem(t: {
    slug: string;
    headline: string;
    summary: string | null;
    article: {
      publishedAt: Date | null;
      readingTime: number | null;
      isMock: boolean;
      category: { name: string; slug: string };
      featuredImage: { url: string } | null;
    };
  }) {
    return {
      slug: t.slug,
      headline: t.headline,
      summary: t.summary,
      category: t.article.category.name,
      categorySlug: t.article.category.slug,
      publishedAt: t.article.publishedAt,
      readingTime: t.article.readingTime,
      imageUrl: t.article.featuredImage?.url ?? null,
      isMock: t.article.isMock,
    };
  }

  async list(locale: string, categorySlug?: string, take = 50) {
    const items = await this.prisma.articleTranslation.findMany({
      where: {
        locale: locale as Locale,
        isPublished: true,
        article: {
          status: 'published',
          deletedAt: null,
          ...(categorySlug ? { category: { slug: categorySlug } } : {}),
        },
      },
      include: { article: { include: { category: true, featuredImage: true } } },
      orderBy: { updatedAt: 'desc' },
      take,
    });
    return items.map((t) => this.mapItem(t));
  }

  /**
   * Single aggregated payload for the public homepage, so the page makes one
   * API call: hero, featured, breaking ticker, latest, trending (recency-based
   * until analytics exist), and up to 4 stories per category. Every card carries
   * `isMock` so the UI can label non-live content and never present it as real.
   */
  async home(locale: string) {
    const items = await this.list(locale, undefined, 60);

    const byCategory = new Map<
      string,
      { slug: string; name: string; items: ReturnType<typeof this.mapItem>[] }
    >();
    for (const it of items) {
      const bucket = byCategory.get(it.categorySlug) ?? {
        slug: it.categorySlug,
        name: it.category,
        items: [],
      };
      if (bucket.items.length < 4) bucket.items.push(it);
      byCategory.set(it.categorySlug, bucket);
    }

    return {
      hero: items[0] ?? null,
      featured: items.slice(1, 4),
      breaking: items.slice(0, 6).map((i) => ({ slug: i.slug, headline: i.headline })),
      latest: items.slice(0, 8),
      trending: items.slice(0, 5),
      categories: Array.from(byCategory.values()),
      generatedAt: new Date().toISOString(),
    };
  }

  async bySlug(locale: string, slug: string) {
    const t = await this.prisma.articleTranslation.findUnique({
      where: { locale_slug: { locale: locale as Locale, slug } },
      include: {
        article: {
          include: {
            category: true,
            sources: true,
            featuredImage: true,
            translations: { where: { isPublished: true } },
          },
        },
      },
    });
    if (!t || !t.isPublished || t.article.status !== 'published') {
      throw new NotFoundException('Article not found');
    }

    const alternates = t.article.translations.map((tr) => ({
      locale: tr.locale,
      path: this.seo.canonicalPath(tr.locale, tr.slug),
    }));
    const images = t.article.featuredImage ? [t.article.featuredImage.url] : [];
    const published = t.article.publishedAt ?? t.article.updatedAt;

    const structuredData = this.seo.structuredData({
      headline: t.headline,
      description: t.seoDescription ?? t.summary ?? '',
      locale: t.locale,
      slug: t.slug,
      images,
      datePublished: published.toISOString(),
      dateModified: t.article.updatedAt.toISOString(),
      sourceUrls: t.article.sources.map((s) => s.url),
    });

    return {
      locale: t.locale,
      slug: t.slug,
      headline: t.headline,
      summary: t.summary,
      body: t.body,
      keyPoints: (t.keyPoints as string[] | null) ?? [],
      seoTitle: t.seoTitle,
      seoDescription: t.seoDescription,
      category: t.article.category.name,
      categorySlug: t.article.category.slug,
      publishedAt: t.article.publishedAt,
      readingTime: t.article.readingTime,
      imageUrl: t.article.featuredImage?.url ?? null,
      imageAlt: t.article.featuredImage?.alt ?? null,
      sources: t.article.sources.map((s) => ({ url: s.url, publisher: s.publisher })),
      canonical: this.seo.canonicalPath(t.locale, t.slug),
      alternates,
      structuredData,
    };
  }

  async sitemap() {
    const items = await this.prisma.articleTranslation.findMany({
      where: { isPublished: true, article: { status: 'published', deletedAt: null } },
      select: { locale: true, slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
      take: 5000,
    });
    return items.map((t) => ({ locale: t.locale, slug: t.slug, updatedAt: t.updatedAt }));
  }
}
