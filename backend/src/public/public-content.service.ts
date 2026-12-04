import { Injectable, NotFoundException } from '@nestjs/common';
import { Locale } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SeoService } from '../publishing/seo.service';

@Injectable()
export class PublicContentService {
  private readonly seo = new SeoService();

  constructor(private readonly prisma: PrismaService) {}

  async list(locale: string) {
    const items = await this.prisma.articleTranslation.findMany({
      where: {
        locale: locale as Locale,
        isPublished: true,
        article: { status: 'published', deletedAt: null },
      },
      include: { article: { include: { category: true, featuredImage: true } } },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });
    return items.map((t) => ({
      slug: t.slug,
      headline: t.headline,
      summary: t.summary,
      category: t.article.category.name,
      categorySlug: t.article.category.slug,
      publishedAt: t.article.publishedAt,
      readingTime: t.article.readingTime,
      imageUrl: t.article.featuredImage?.url ?? null,
    }));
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
