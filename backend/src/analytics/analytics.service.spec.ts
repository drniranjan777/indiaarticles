import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  const prisma: any = {
    article: {
      groupBy: jest.fn().mockResolvedValue([
        { status: 'published', _count: { _all: 3 } },
        { status: 'draft', _count: { _all: 1 } },
      ]),
    },
    articleTranslation: {
      groupBy: jest.fn().mockResolvedValue([
        { locale: 'en', _count: { _all: 3 } },
        { locale: 'hi', _count: { _all: 2 } },
      ]),
    },
    aiAgentRun: {
      aggregate: jest.fn().mockResolvedValue({
        _sum: { costUsd: 1.5, tokensInput: 100, tokensOutput: 50 },
      }),
      groupBy: jest.fn().mockResolvedValue([
        { status: 'succeeded', _count: { _all: 10 } },
        { status: 'failed', _count: { _all: 1 } },
      ]),
    },
    aiQualityCheck: {
      groupBy: jest.fn().mockResolvedValue([
        { passed: true, _count: { _all: 4 } },
        { passed: false, _count: { _all: 1 } },
      ]),
    },
    workflowRun: {
      groupBy: jest.fn().mockResolvedValue([{ status: 'completed', _count: { _all: 2 } }]),
    },
  };

  it('aggregates platform metrics', async () => {
    const service = new AnalyticsService(prisma);
    const o = await service.overview();

    expect(o.articlesByStatus.published).toBe(3);
    expect(o.publishedByLocale.en).toBe(3);
    expect(o.ai.costUsd).toBe(1.5);
    expect(o.ai.tokensInput).toBe(100);
    expect(o.agentRunsByStatus.succeeded).toBe(10);
    expect(o.qualityChecks.passed).toBe(4);
    expect(o.qualityChecks.failed).toBe(1);
    expect(o.qualityChecks.passRate).toBeCloseTo(0.8);
    expect(o.workflowRunsByStatus.completed).toBe(2);
  });
});

describe('AnalyticsService.dashboard', () => {
  function makePrisma(): any {
    return {
      article: {
        count: jest.fn().mockResolvedValueOnce(50).mockResolvedValueOnce(30), // total, published
        groupBy: jest.fn().mockResolvedValue([
          { categoryId: 'c1', _count: { _all: 5 } },
          { categoryId: 'c2', _count: { _all: 9 } },
        ]),
      },
      category: {
        count: jest.fn().mockResolvedValue(12),
        findMany: jest.fn().mockResolvedValue([
          { id: 'c1', name: 'India News', slug: 'india-news' },
          { id: 'c2', name: 'Business', slug: 'business-economy' },
        ]),
      },
      aiAgentRun: {
        count: jest
          .fn()
          .mockResolvedValueOnce(8) // runsToday
          .mockResolvedValueOnce(8) // runsDoneToday
          .mockResolvedValueOnce(0), // agentFailedToday
        aggregate: jest.fn().mockResolvedValue({ _sum: { costUsd: 2.5 } }),
      },
      workflowRun: { count: jest.fn().mockResolvedValue(0) },
      aiQualityCheck: {
        groupBy: jest.fn().mockResolvedValue([
          { passed: true, _count: { _all: 4 } },
          { passed: false, _count: { _all: 1 } },
        ]),
      },
      aiAgent: {
        findMany: jest.fn().mockResolvedValue([
          { key: 'orchestrator', name: 'Orchestrator', runs: [] },
          { key: 'research', name: 'Research Agent', runs: [{ status: 'succeeded', finishedAt: new Date() }] },
          { key: 'writing', name: 'Writing Agent', runs: [] },
        ]),
      },
      articleTranslation: {
        findMany: jest.fn().mockResolvedValue([
          {
            slug: 'a',
            headline: 'Headline A',
            article: {
              category: { name: 'India News', slug: 'india-news' },
              featuredImage: null,
              status: 'published',
              publishedAt: new Date(),
              readingTime: 3,
              isMock: false,
            },
          },
        ]),
      },
      automationSchedule: {
        findFirst: jest.fn().mockResolvedValue({
          name: 'Daily News Cycle',
          nextRunAt: new Date(),
          cron: '0 6 * * *',
          timezone: 'Asia/Kolkata',
          status: 'active',
        }),
      },
    };
  }

  it('builds the dashboard payload from real figures only', async () => {
    const service = new AnalyticsService(makePrisma());
    const d = await service.dashboard();

    expect(d.stats.totalArticles).toBe(50);
    expect(d.stats.publishedArticles).toBe(30);
    expect(d.stats.activeCategories).toBe(12);
    expect(d.stats.aiRunsToday).toEqual({ done: 8, total: 8 });
    expect(d.stats.failedJobsToday).toBe(0);
    expect(d.stats.qcPassRate).toBeCloseTo(0.8);
    expect(d.stats.aiCostUsd).toBe(2.5);

    // Traffic/page views are not tracked — never fabricated.
    expect(d.traffic).toBeNull();
    expect(d.pageViews).toBeNull();

    // Orchestrator excluded; latest run status surfaced.
    expect(d.agentStatus.map((a) => a.key)).toEqual(['research', 'writing']);
    expect(d.agentStatus[0].status).toBe('succeeded');
    expect(d.agentStatus[1].status).toBe('pending');

    // Category performance sorted by count desc.
    expect(d.categoryPerformance[0]).toEqual({ name: 'Business', slug: 'business-economy', count: 9 });

    expect(d.recentArticles[0].slug).toBe('a');
    expect(d.nextRun?.name).toBe('Daily News Cycle');
  });
});
