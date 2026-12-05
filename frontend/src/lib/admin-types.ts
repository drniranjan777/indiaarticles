export interface DashboardData {
  stats: {
    totalArticles: number;
    publishedArticles: number;
    activeCategories: number;
    aiRunsToday: { done: number; total: number };
    failedJobsToday: number;
    qcPassRate: number;
    aiCostUsd: number;
  };
  traffic: { labels: string[]; pageViews: number[]; visitors: number[] } | null;
  pageViews: number | null;
  agentStatus: Array<{ key: string; name: string; status: string; finishedAt: string | null }>;
  categoryPerformance: Array<{ name: string; slug: string; count: number }>;
  recentArticles: Array<{
    slug: string;
    headline: string;
    category: string;
    categorySlug: string;
    status: string;
    publishedAt: string | null;
    readingTime: number | null;
    imageUrl: string | null;
    isMock: boolean;
  }>;
  nextRun: { name: string; nextRunAt: string | null; cron: string; timezone: string; status: string } | null;
  generatedAt: string;
}
