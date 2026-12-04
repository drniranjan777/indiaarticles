import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ArticleStatus, ResearchItemStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AiProvider } from './provider/ai-provider';
import { NewsroomRepository } from './repository/newsroom.repository';
import { CycleReport, NewsroomOrchestrator } from './orchestrator';

@Injectable()
export class NewsroomService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: NewsroomRepository,
    private readonly provider: AiProvider,
    private readonly config: ConfigService,
  ) {}

  run(): Promise<CycleReport> {
    const orchestrator = new NewsroomOrchestrator(this.repo, this.provider, {
      selectionThreshold: this.config.get<number>('newsroom.selectionThreshold') ?? 0.45,
      costBudgetUsd: this.config.get<number>('ai.costBudgetUsd') ?? 0,
    });
    return orchestrator.runDailyCycle();
  }

  status() {
    return {
      provider: this.provider.name,
      isMock: this.provider.isMock,
      selectionThreshold: this.config.get<number>('newsroom.selectionThreshold') ?? 0.45,
      costBudgetUsd: this.config.get<number>('ai.costBudgetUsd') ?? 0,
    };
  }

  listResearch(status?: string) {
    const valid = status && (Object.values(ResearchItemStatus) as string[]).includes(status);
    return this.prisma.aiResearchItem.findMany({
      where: valid ? { status: status as ResearchItemStatus } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  listArticles(status?: string) {
    const valid = status && (Object.values(ArticleStatus) as string[]).includes(status);
    return this.prisma.article.findMany({
      where: { deletedAt: null, ...(valid ? { status: status as ArticleStatus } : {}) },
      include: {
        category: true,
        translations: true,
        sources: true,
        qualityChecks: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getArticle(id: string) {
    const article = await this.prisma.article.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: true,
        translations: true,
        sources: true,
        qualityChecks: { orderBy: { createdAt: 'desc' } },
        versions: { orderBy: { version: 'desc' } },
      },
    });
    if (!article) {
      throw new NotFoundException('Article not found');
    }
    return article;
  }
}
