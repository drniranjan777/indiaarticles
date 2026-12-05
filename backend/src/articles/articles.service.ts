import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ArticleStatus, Locale, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateTranslationDto, LOCALES } from './dto/update-translation.dto';

export interface ListParams {
  status?: string;
  categoryId?: string;
  q?: string;
  take?: number;
  skip?: number;
}

@Injectable()
export class ArticlesService {
  constructor(private readonly prisma: PrismaService) {}

  private pickTranslation(translations: any[], locale = 'en') {
    return translations.find((t) => t.locale === locale) ?? translations[0] ?? null;
  }

  private toListItem(a: any) {
    const t = this.pickTranslation(a.translations);
    const locales = a.translations.map((x: any) => x.locale);
    return {
      id: a.id,
      headline: t?.headline ?? '(untitled)',
      slug: t?.slug ?? null,
      status: a.status,
      category: a.category?.name ?? null,
      categorySlug: a.category?.slug ?? null,
      isMock: a.isMock,
      readingTime: a.readingTime,
      publishedAt: a.publishedAt,
      updatedAt: a.updatedAt,
      locales,
      publishedLocales: a.translations.filter((x: any) => x.isPublished).map((x: any) => x.locale),
      sourceCount: a._count?.sources ?? 0,
    };
  }

  async list(params: ListParams) {
    const take = Math.min(Math.max(params.take ?? 50, 1), 200);
    const skip = Math.max(params.skip ?? 0, 0);

    const where: Prisma.ArticleWhereInput = { deletedAt: null };
    if (params.status) where.status = params.status as ArticleStatus;
    if (params.categoryId) where.categoryId = params.categoryId;
    if (params.q) {
      where.translations = {
        some: { headline: { contains: params.q, mode: 'insensitive' } },
      };
    }

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.article.count({ where }),
      this.prisma.article.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        take,
        skip,
        include: {
          category: true,
          translations: true,
          _count: { select: { sources: true } },
        },
      }),
    ]);
    return { total, take, skip, items: rows.map((r) => this.toListItem(r)) };
  }

  async get(id: string) {
    const a = await this.prisma.article.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: true,
        translations: { orderBy: { locale: 'asc' } },
        sources: { orderBy: { createdAt: 'asc' } },
        qualityChecks: { orderBy: { createdAt: 'desc' }, take: 1 },
        featuredImage: true,
      },
    });
    if (!a) throw new NotFoundException('Article not found');
    return {
      id: a.id,
      status: a.status,
      isMock: a.isMock,
      readingTime: a.readingTime,
      publishedAt: a.publishedAt,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
      category: a.category
        ? { id: a.category.id, name: a.category.name, slug: a.category.slug }
        : null,
      featuredImage: a.featuredImage
        ? { id: a.featuredImage.id, url: a.featuredImage.url, alt: a.featuredImage.alt }
        : null,
      translations: a.translations.map((t) => this.translationDto(t)),
      sources: a.sources.map((s) => ({
        id: s.id,
        url: s.url,
        publisher: s.publisher,
        publishedAt: s.publishedAt,
      })),
      latestQualityCheck: a.qualityChecks[0]
        ? {
            passed: a.qualityChecks[0].passed,
            score: a.qualityChecks[0].score,
            checks: a.qualityChecks[0].checks,
          }
        : null,
    };
  }

  private translationDto(t: any) {
    return {
      id: t.id,
      locale: t.locale,
      slug: t.slug,
      headline: t.headline,
      summary: t.summary,
      body: t.body,
      seoTitle: t.seoTitle,
      seoDescription: t.seoDescription,
      isPublished: t.isPublished,
      updatedAt: t.updatedAt,
    };
  }

  async updateStatus(id: string, status: string) {
    const a = await this.prisma.article.findFirst({ where: { id, deletedAt: null } });
    if (!a) throw new NotFoundException('Article not found');
    const next = status as ArticleStatus;

    const data: Prisma.ArticleUpdateInput = { status: next };
    if (next === 'published') data.publishedAt = a.publishedAt ?? new Date();
    await this.prisma.article.update({ where: { id }, data });

    // Keep public visibility in sync: a story is live only when the article is
    // published AND the per-locale translation is marked published.
    if (next === 'published') {
      await this.prisma.articleTranslation.updateMany({
        where: { articleId: id, NOT: { body: null } },
        data: { isPublished: true },
      });
    } else {
      await this.prisma.articleTranslation.updateMany({
        where: { articleId: id },
        data: { isPublished: false },
      });
    }
    return this.get(id);
  }

  async remove(id: string) {
    const a = await this.prisma.article.findFirst({ where: { id, deletedAt: null } });
    if (!a) throw new NotFoundException('Article not found');
    await this.prisma.articleTranslation.updateMany({
      where: { articleId: id },
      data: { isPublished: false },
    });
    await this.prisma.article.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'archived' },
    });
    return { deleted: true };
  }

  async updateTranslation(articleId: string, locale: string, dto: UpdateTranslationDto) {
    if (!LOCALES.includes(locale as any)) {
      throw new BadRequestException(`Unsupported locale "${locale}".`);
    }
    const loc = locale as Locale;
    const article = await this.prisma.article.findFirst({ where: { id: articleId, deletedAt: null } });
    if (!article) throw new NotFoundException('Article not found');

    const existing = await this.prisma.articleTranslation.findUnique({
      where: { articleId_locale: { articleId, locale: loc } },
    });

    const slug = dto.slug ?? existing?.slug;
    if (!slug) throw new BadRequestException('A slug is required.');

    const clash = await this.prisma.articleTranslation.findFirst({
      where: { locale: loc, slug, NOT: { articleId } },
    });
    if (clash) throw new ConflictException('Another article already uses that slug for this locale.');

    if (!existing) {
      if (!dto.headline) throw new BadRequestException('A headline is required for a new translation.');
      const created = await this.prisma.articleTranslation.create({
        data: {
          articleId,
          locale: loc,
          slug,
          headline: dto.headline,
          summary: dto.summary,
          body: dto.body,
          seoTitle: dto.seoTitle,
          seoDescription: dto.seoDescription,
          isPublished: dto.isPublished ?? false,
        },
      });
      return this.translationDto(created);
    }

    const updated = await this.prisma.articleTranslation.update({
      where: { id: existing.id },
      data: {
        slug,
        ...(dto.headline !== undefined ? { headline: dto.headline } : {}),
        ...(dto.summary !== undefined ? { summary: dto.summary } : {}),
        ...(dto.body !== undefined ? { body: dto.body } : {}),
        ...(dto.seoTitle !== undefined ? { seoTitle: dto.seoTitle } : {}),
        ...(dto.seoDescription !== undefined ? { seoDescription: dto.seoDescription } : {}),
        ...(dto.isPublished !== undefined ? { isPublished: dto.isPublished } : {}),
      },
    });
    return this.translationDto(updated);
  }

  /** SEO completeness across translations (powers the SEO Manager). */
  async seoOverview() {
    const translations = await this.prisma.articleTranslation.findMany({
      where: { article: { deletedAt: null } },
      orderBy: { updatedAt: 'desc' },
      take: 200,
      include: { article: { include: { category: true } } },
    });
    return translations.map((t) => ({
      id: t.id,
      articleId: t.articleId,
      locale: t.locale,
      slug: t.slug,
      headline: t.headline,
      seoTitle: t.seoTitle,
      seoDescription: t.seoDescription,
      hasSeoTitle: !!t.seoTitle,
      hasSeoDescription: !!t.seoDescription,
      titleLength: (t.seoTitle ?? t.headline ?? '').length,
      descriptionLength: (t.seoDescription ?? t.summary ?? '').length,
      isPublished: t.isPublished,
      status: t.article.status,
      category: t.article.category?.name ?? null,
    }));
  }

  /** Per-article translation coverage matrix (powers the Translation Manager). */
  async translationCoverage() {
    const articles = await this.prisma.article.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: 'desc' },
      take: 200,
      include: { category: true, translations: true },
    });
    return articles.map((a) => {
      const byLocale: Record<string, { exists: boolean; hasBody: boolean; isPublished: boolean }> = {};
      for (const loc of LOCALES) {
        const t = a.translations.find((x) => x.locale === loc);
        byLocale[loc] = t
          ? { exists: true, hasBody: !!t.body, isPublished: t.isPublished }
          : { exists: false, hasBody: false, isPublished: false };
      }
      const en = a.translations.find((x) => x.locale === 'en') ?? a.translations[0];
      return {
        id: a.id,
        headline: en?.headline ?? '(untitled)',
        category: a.category?.name ?? null,
        status: a.status,
        locales: byLocale,
      };
    });
  }
}
