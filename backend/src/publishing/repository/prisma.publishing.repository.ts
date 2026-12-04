import { Injectable } from '@nestjs/common';
import { ArticleStatus, Locale, Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { GeneratedImage } from '../../newsroom/provider/ai-provider';
import {
  DraftForPublish,
  PublishingRepository,
  TranslationData,
} from './publishing.repository';

@Injectable()
export class PrismaPublishingRepository extends PublishingRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async listApprovedDrafts(): Promise<DraftForPublish[]> {
    const articles = await this.prisma.article.findMany({
      where: { status: ArticleStatus.approved, deletedAt: null, publishedAt: null },
      include: {
        translations: { where: { locale: Locale.en } },
        sources: true,
        qualityChecks: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'asc' },
    });

    return articles
      .filter((a) => a.translations.length > 0)
      .map((a) => {
        const en = a.translations[0];
        return {
          articleId: a.id,
          categoryId: a.categoryId,
          isMock: a.isMock,
          qualityPassed: a.qualityChecks[0]?.passed ?? false,
          publishedAt: a.publishedAt,
          en: {
            headline: en.headline,
            summary: en.summary ?? '',
            body: en.body ?? '',
            keyPoints: (en.keyPoints as string[] | null) ?? [],
          },
          sources: a.sources.map((s) => ({ url: s.url, publisher: s.publisher })),
        };
      });
  }

  async upsertTranslation(
    articleId: string,
    locale: string,
    data: TranslationData,
  ): Promise<void> {
    const existing = await this.prisma.articleTranslation.findUnique({
      where: { articleId_locale: { articleId, locale: locale as Locale } },
    });
    if (existing) {
      // Keep the existing slug; refresh content + SEO.
      await this.prisma.articleTranslation.update({
        where: { id: existing.id },
        data: {
          headline: data.headline,
          summary: data.summary,
          body: data.body,
          keyPoints: data.keyPoints as unknown as Prisma.InputJsonValue,
          seoTitle: data.seoTitle,
          seoDescription: data.seoDescription,
        },
      });
      return;
    }
    await this.prisma.articleTranslation.create({
      data: {
        articleId,
        locale: locale as Locale,
        slug: `${data.slug}-${randomUUID().slice(0, 8)}`,
        headline: data.headline,
        summary: data.summary,
        body: data.body,
        keyPoints: data.keyPoints as unknown as Prisma.InputJsonValue,
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
        isPublished: false,
      },
    });
  }

  async setFeaturedImage(articleId: string, image: GeneratedImage): Promise<void> {
    const asset = await this.prisma.mediaAsset.create({
      data: {
        url: image.url,
        alt: image.alt,
        provider: image.provider,
        isMock: image.isMock,
        licence: image.licence,
        prompt: image.prompt,
      },
    });
    await this.prisma.article.update({
      where: { id: articleId },
      data: { featuredImageId: asset.id },
    });
  }

  async markPublished(articleId: string, locales: string[], publishedAt: Date): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.articleTranslation.updateMany({
        where: { articleId, locale: { in: locales as Locale[] } },
        data: { isPublished: true },
      }),
      this.prisma.article.update({
        where: { id: articleId },
        data: { status: ArticleStatus.published, publishedAt },
      }),
    ]);
  }
}
