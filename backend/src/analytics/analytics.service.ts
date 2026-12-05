import { Injectable } from '@nestjs/common';
import { Locale } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type GroupRow = { _count: { _all: number } } & Record<string, unknown>;

function toMap(rows: GroupRow[], key: string): Record<string, number> {
  return Object.fromEntries(rows.map((r) => [String(r[key]), r._count._all]));
}

/** Start of "today" in India Standard Time, as a UTC instant. */
function istStartOfDay(now = new Date()): Date {
  const istOffsetMs = 5.5 * 3600 * 1000;
  const ist = new Date(now.getTime() + istOffsetMs);
  const midnightUtc = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  return new Date(midnightUtc - istOffsetMs);
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const [articles, published, cost, agentRuns, qc, workflows] = await Promise.all([
      this.prisma.article.groupBy({ by: ['status'], _count: { _all: true }, where: { deletedAt: null } }),
      this.prisma.articleTranslation.groupBy({ by: ['locale'], _count: { _all: true }, where: { isPublished: true } }),
      this.prisma.aiAgentRun.aggregate({ _sum: { costUsd: true, tokensInput: true, tokensOutput: true } }),
      this.prisma.aiAgentRun.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.aiQualityCheck.groupBy({ by: ['passed'], _count: { _all: true } }),
      this.prisma.workflowRun.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);

    const qcMap = toMap(qc as unknown as GroupRow[], 'passed');
    const passed = qcMap['true'] ?? 0;
    const failed = qcMap['false'] ?? 0;

    return {
      articlesByStatus: toMap(articles as unknown as GroupRow[], 'status'),
      publishedByLocale: toMap(published as unknown as GroupRow[], 'locale'),
      ai: {
        costUsd: Number(cost._sum.costUsd ?? 0),
        tokensInput: cost._sum.tokensInput ?? 0,
        tokensOutput: cost._sum.tokensOutput ?? 0,
      },
      agentRunsByStatus: toMap(agentRuns as unknown as GroupRow[], 'status'),
      qualityChecks: {
        passed,
        failed,
        passRate: passed + failed > 0 ? passed / (passed + failed) : 0,
      },
      workflowRunsByStatus: toMap(workflows as unknown as GroupRow[], 'status'),
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Aggregated payload for the admin dashboard. Every number is a real database
   * figure — there is no traffic/page-view tracking, so those are returned as
   * null and the UI labels them "not tracked" rather than inventing values.
   */
  async dashboard() {
    const startOfDay = istStartOfDay();

    const [
      totalArticles,
      publishedArticles,
      activeCategories,
      runsToday,
      runsDoneToday,
      agentFailedToday,
      workflowFailedToday,
      cost,
      qc,
      agents,
      catRows,
      categories,
      recent,
      schedule,
    ] = await Promise.all([
      this.prisma.article.count({ where: { deletedAt: null } }),
      this.prisma.article.count({ where: { status: 'published', deletedAt: null } }),
      this.prisma.category.count({ where: { isActive: true } }),
      this.prisma.aiAgentRun.count({ where: { createdAt: { gte: startOfDay } } }),
      this.prisma.aiAgentRun.count({ where: { createdAt: { gte: startOfDay }, status: 'succeeded' } }),
      this.prisma.aiAgentRun.count({ where: { createdAt: { gte: startOfDay }, status: 'failed' } }),
      this.prisma.workflowRun.count({ where: { createdAt: { gte: startOfDay }, status: 'failed' } }),
      this.prisma.aiAgentRun.aggregate({ _sum: { costUsd: true } }),
      this.prisma.aiQualityCheck.groupBy({ by: ['passed'], _count: { _all: true } }),
      this.prisma.aiAgent.findMany({
        orderBy: { createdAt: 'asc' },
        include: {
          runs: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { status: true, finishedAt: true },
          },
        },
      }),
      this.prisma.article.groupBy({
        by: ['categoryId'],
        _count: { _all: true },
        where: { deletedAt: null },
      }),
      this.prisma.category.findMany({ select: { id: true, name: true, slug: true } }),
      this.prisma.articleTranslation.findMany({
        where: { locale: 'en' as Locale },
        include: { article: { include: { category: true, featuredImage: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),
      this.prisma.automationSchedule.findFirst({ orderBy: { nextRunAt: 'asc' } }),
    ]);

    const qcMap = toMap(qc as unknown as GroupRow[], 'passed');
    const passed = qcMap['true'] ?? 0;
    const failed = qcMap['false'] ?? 0;

    const agentStatus = agents
      .filter((a) => a.key !== 'orchestrator')
      .map((a) => ({
        key: a.key,
        name: a.name,
        status: a.runs[0]?.status ?? 'pending',
        finishedAt: a.runs[0]?.finishedAt ?? null,
      }));

    const catName = new Map(categories.map((c) => [c.id, c]));
    const categoryPerformance = (catRows as Array<{ categoryId: string; _count: { _all: number } }>)
      .map((r) => ({
        name: catName.get(r.categoryId)?.name ?? 'Unknown',
        slug: catName.get(r.categoryId)?.slug ?? '',
        count: r._count._all,
      }))
      .sort((a, b) => b.count - a.count);

    const recentArticles = recent.map((t) => ({
      slug: t.slug,
      headline: t.headline,
      category: t.article.category.name,
      categorySlug: t.article.category.slug,
      status: t.article.status,
      publishedAt: t.article.publishedAt,
      readingTime: t.article.readingTime,
      imageUrl: t.article.featuredImage?.url ?? null,
      isMock: t.article.isMock,
    }));

    return {
      stats: {
        totalArticles,
        publishedArticles,
        activeCategories,
        aiRunsToday: { done: runsDoneToday, total: runsToday },
        failedJobsToday: agentFailedToday + workflowFailedToday,
        qcPassRate: passed + failed > 0 ? passed / (passed + failed) : 0,
        aiCostUsd: Number(cost._sum.costUsd ?? 0),
      },
      // No analytics/traffic tracking exists — null, never fabricated.
      traffic: null as null | { labels: string[]; pageViews: number[]; visitors: number[] },
      pageViews: null as number | null,
      agentStatus,
      categoryPerformance,
      recentArticles,
      nextRun: schedule
        ? {
            name: schedule.name,
            nextRunAt: schedule.nextRunAt,
            cron: schedule.cron,
            timezone: schedule.timezone,
            status: schedule.status,
          }
        : null,
      generatedAt: new Date().toISOString(),
    };
  }
}
