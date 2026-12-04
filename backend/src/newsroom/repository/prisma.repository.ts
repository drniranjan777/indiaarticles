import { Injectable } from '@nestjs/common';
import {
  AgentRunStatus,
  ArticleStatus,
  Locale,
  Prisma,
  ResearchItemStatus,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { readingTimeMinutes, slugify } from '../util/text';
import {
  ActiveCategory,
  AgentRunInput,
  CreateDraftInput,
  NewsroomRepository,
  SaveResearchItemInput,
} from './newsroom.repository';

function toDate(iso?: string): Date | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? null : new Date(ts);
}

@Injectable()
export class PrismaNewsroomRepository extends NewsroomRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async createWorkflowRun(): Promise<string | null> {
    const run = await this.prisma.workflowRun.create({
      data: { status: 'running', startedAt: new Date() },
    });
    return run.id;
  }

  async completeWorkflowRun(
    id: string | null,
    status: 'completed' | 'failed',
    metadata?: unknown,
  ): Promise<void> {
    if (!id) return;
    await this.prisma.workflowRun.update({
      where: { id },
      data: {
        status,
        finishedAt: new Date(),
        metadata: (metadata ?? undefined) as Prisma.InputJsonValue,
      },
    });
  }

  async listActiveCategories(): Promise<ActiveCategory[]> {
    const categories = await this.prisma.category.findMany({
      where: { isActive: true, isPaused: false },
      orderBy: { sortOrder: 'asc' },
    });
    return categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      dailyTarget: c.dailyTarget,
    }));
  }

  async saveResearchItem(input: SaveResearchItemInput): Promise<string> {
    const { item } = input;
    const c = item.candidate;
    const row = await this.prisma.aiResearchItem.create({
      data: {
        workflowRunId: input.workflowRunId,
        categoryId: input.categoryId,
        title: c.title,
        summary: c.summary,
        url: c.url,
        publisher: c.publisher,
        publishedAt: toDate(c.publishedAt),
        claims: c.claims as unknown as Prisma.InputJsonValue,
        sources: c.sources as unknown as Prisma.InputJsonValue,
        provider: input.provider,
        isMock: input.isMock,
        reliability: item.reliability,
        relevance: item.relevance,
        recency: item.recency,
        evidence: item.evidence,
        overallScore: item.overallScore,
        clusterId: item.clusterId,
        status: item.status as ResearchItemStatus,
        rejectionReason: item.rejectionReason,
      },
    });
    return row.id;
  }

  async updateResearchStatus(id: string, status: 'drafted' | 'selected'): Promise<void> {
    await this.prisma.aiResearchItem.update({
      where: { id },
      data: { status: status as ResearchItemStatus },
    });
  }

  async createDraft(input: CreateDraftInput): Promise<string> {
    const { article, item } = input;
    const c = item.candidate;
    const slug = `${slugify(article.headline)}-${randomUUID().slice(0, 8)}`;

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.article.create({
        data: {
          categoryId: input.categoryId,
          status: input.status === 'approved' ? ArticleStatus.approved : ArticleStatus.in_review,
          readingTime: readingTimeMinutes(article.body),
          isMock: input.isMock,
          translations: {
            create: {
              locale: Locale.en,
              slug,
              headline: article.headline,
              summary: article.summary,
              body: article.body,
              keyPoints: article.keyPoints as unknown as Prisma.InputJsonValue,
              seoTitle: article.headline.slice(0, 60),
              seoDescription: article.summary.slice(0, 160),
              isPublished: false,
            },
          },
          sources: {
            create: c.sources.map((s) => ({
              url: s.url,
              publisher: s.publisher,
              publishedAt: toDate(s.publishedAt),
            })),
          },
          qualityChecks: {
            create: {
              passed: input.quality.passed,
              score: input.quality.score,
              checks: input.quality.checks as unknown as Prisma.InputJsonValue,
            },
          },
          versions: {
            create: {
              version: 1,
              snapshot: {
                article,
                candidate: c,
                scores: {
                  reliability: item.reliability,
                  relevance: item.relevance,
                  recency: item.recency,
                  evidence: item.evidence,
                  overallScore: item.overallScore,
                },
                provider: input.provider,
                isMock: input.isMock,
              } as unknown as Prisma.InputJsonValue,
            },
          },
        },
      });

      if (input.researchItemId) {
        await tx.aiResearchItem.update({
          where: { id: input.researchItemId },
          data: { status: ResearchItemStatus.drafted },
        });
      }

      return created.id;
    });
  }

  async recordAgentRun(input: AgentRunInput): Promise<void> {
    const agent = await this.prisma.aiAgent.findUnique({ where: { key: input.agentKey } });
    if (!agent) return;
    const statusMap: Record<string, AgentRunStatus> = {
      succeeded: AgentRunStatus.succeeded,
      failed: AgentRunStatus.failed,
      skipped: AgentRunStatus.skipped,
    };
    await this.prisma.aiAgentRun.create({
      data: {
        agentId: agent.id,
        workflowRunId: input.workflowRunId,
        status: statusMap[input.status],
        model: input.model,
        tokensInput: input.tokensInput,
        tokensOutput: input.tokensOutput,
        costUsd: input.costUsd ?? 0,
        error: input.error,
        startedAt: new Date(),
        finishedAt: new Date(),
      },
    });
  }
}
