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

  /**
   * AI / API usage: token spend and cost from real agent-run records. The LLM
   * never invents these — they are summed from stored run metadata.
   */
  async aiUsage(days = 14) {
    const since = new Date(Date.now() - days * 24 * 3600 * 1000);

    const [totals, byAgentRows, byModelRows, recentRuns, agents] = await Promise.all([
      this.prisma.aiAgentRun.aggregate({
        _sum: { costUsd: true, tokensInput: true, tokensOutput: true },
        _count: { _all: true },
      }),
      this.prisma.aiAgentRun.groupBy({
        by: ['agentId'],
        _sum: { costUsd: true, tokensInput: true, tokensOutput: true },
        _count: { _all: true },
      }),
      this.prisma.aiAgentRun.groupBy({
        by: ['model'],
        _sum: { costUsd: true, tokensInput: true, tokensOutput: true },
        _count: { _all: true },
      }),
      this.prisma.aiAgentRun.findMany({
        where: { createdAt: { gte: since } },
        select: { createdAt: true, costUsd: true, tokensInput: true, tokensOutput: true },
      }),
      this.prisma.aiAgent.findMany({ select: { id: true, key: true, name: true } }),
    ]);

    const agentMap = new Map(agents.map((a) => [a.id, a]));
    const byAgent = byAgentRows
      .map((r) => ({
        key: agentMap.get(r.agentId)?.key ?? 'unknown',
        name: agentMap.get(r.agentId)?.name ?? 'Unknown',
        runs: r._count._all,
        costUsd: Number(r._sum.costUsd ?? 0),
        tokensInput: r._sum.tokensInput ?? 0,
        tokensOutput: r._sum.tokensOutput ?? 0,
      }))
      .sort((a, b) => b.costUsd - a.costUsd);

    const byModel = byModelRows
      .map((r) => ({
        model: r.model ?? '(unspecified)',
        runs: r._count._all,
        costUsd: Number(r._sum.costUsd ?? 0),
        tokensInput: r._sum.tokensInput ?? 0,
        tokensOutput: r._sum.tokensOutput ?? 0,
      }))
      .sort((a, b) => b.costUsd - a.costUsd);

    // Daily buckets (IST calendar day) for the trend chart.
    const istOffsetMs = 5.5 * 3600 * 1000;
    const dayKey = (d: Date) => new Date(d.getTime() + istOffsetMs).toISOString().slice(0, 10);
    const dailyMap = new Map<string, { costUsd: number; tokens: number; runs: number }>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 3600 * 1000);
      dailyMap.set(dayKey(d), { costUsd: 0, tokens: 0, runs: 0 });
    }
    for (const r of recentRuns) {
      const k = dayKey(r.createdAt);
      const bucket = dailyMap.get(k);
      if (!bucket) continue;
      bucket.costUsd += Number(r.costUsd ?? 0);
      bucket.tokens += (r.tokensInput ?? 0) + (r.tokensOutput ?? 0);
      bucket.runs += 1;
    }
    const daily = Array.from(dailyMap.entries()).map(([date, v]) => ({ date, ...v }));

    return {
      totals: {
        runs: totals._count._all,
        costUsd: Number(totals._sum.costUsd ?? 0),
        tokensInput: totals._sum.tokensInput ?? 0,
        tokensOutput: totals._sum.tokensOutput ?? 0,
      },
      byAgent,
      byModel,
      daily,
      windowDays: days,
      generatedAt: new Date().toISOString(),
    };
  }
}
