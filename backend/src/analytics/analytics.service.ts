import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type GroupRow = { _count: { _all: number } } & Record<string, unknown>;

function toMap(rows: GroupRow[], key: string): Record<string, number> {
  return Object.fromEntries(rows.map((r) => [String(r[key]), r._count._all]));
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
}
