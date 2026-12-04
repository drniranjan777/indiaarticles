import { Injectable, NotFoundException } from '@nestjs/common';
import { ArticleStatus, Locale, Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { readingTimeMinutes, slugify } from '../../newsroom/util/text';
import {
  CreateReportDraftInput,
  FinancialReportRepository,
} from './financial-report.repository';

const FINANCE_CATEGORY_SLUG = 'stock-market-finance';

@Injectable()
export class PrismaFinancialReportRepository extends FinancialReportRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async createReportDraft(input: CreateReportDraftInput): Promise<string> {
    const category = await this.prisma.category.findUnique({
      where: { slug: FINANCE_CATEGORY_SLUG },
    });
    if (!category) {
      throw new NotFoundException(`Category "${FINANCE_CATEGORY_SLUG}" not found (run the seed)`);
    }

    const slug = `${slugify(input.headline)}-${randomUUID().slice(0, 8)}`;
    const article = await this.prisma.article.create({
      data: {
        categoryId: category.id,
        status: input.status === 'approved' ? ArticleStatus.approved : ArticleStatus.in_review,
        readingTime: readingTimeMinutes(input.body),
        isMock: input.isMock,
        translations: {
          create: {
            locale: Locale.en,
            slug,
            headline: input.headline,
            summary: input.summary,
            body: input.body,
            keyPoints: input.keyPoints as unknown as Prisma.InputJsonValue,
            seoTitle: input.headline.slice(0, 60),
            seoDescription: input.summary.slice(0, 160),
            isPublished: false,
          },
        },
        sources: {
          create: {
            url: `about:financial-engine/${input.exchange}/${input.symbol}`,
            publisher: input.provider,
          },
        },
        qualityChecks: {
          create: {
            passed: input.validationPassed,
            score: input.validationPassed ? 1 : 0,
            checks: input.validationIssues as unknown as Prisma.InputJsonValue,
          },
        },
        versions: {
          create: { version: 1, snapshot: input.snapshot as unknown as Prisma.InputJsonValue },
        },
      },
    });
    return article.id;
  }

  async listReports(): Promise<unknown[]> {
    return this.prisma.article.findMany({
      where: { deletedAt: null, category: { slug: FINANCE_CATEGORY_SLUG } },
      include: {
        translations: { where: { locale: Locale.en } },
        qualityChecks: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
