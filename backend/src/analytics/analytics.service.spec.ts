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
