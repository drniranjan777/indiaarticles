'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { useAuth } from '@/lib/auth';

interface Overview {
  articlesByStatus: Record<string, number>;
  publishedByLocale: Record<string, number>;
  ai: { costUsd: number; tokensInput: number; tokensOutput: number };
  agentRunsByStatus: Record<string, number>;
  qualityChecks: { passed: number; failed: number; passRate: number };
  workflowRunsByStatus: Record<string, number>;
  generatedAt: string;
}

function sum(map: Record<string, number>): number {
  return Object.values(map).reduce((a, b) => a + b, 0);
}

function CountTable({ title, map }: { title: string; map: Record<string, number> }) {
  const entries = Object.entries(map);
  return (
    <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <p className="mb-2 text-sm font-semibold">{title}</p>
      {entries.length === 0 ? (
        <p className="text-sm text-gray-400">No data.</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {entries.map(([k, v]) => (
            <li key={k} className="flex justify-between">
              <span className="text-gray-500">{k}</span>
              <span className="font-medium">{v}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AnalyticsInner() {
  const { authFetch } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch('/analytics/overview');
      if (res.ok) setData(await res.json());
      else if (res.status === 403) setError('Your role cannot view analytics.');
      else setError(`Could not load analytics (${res.status}).`);
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <h1 className="text-2xl font-bold">SEO &amp; Analytics</h1>

      {error && (
        <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      {data && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Articles', value: sum(data.articlesByStatus) },
              { label: 'Published (all locales)', value: sum(data.publishedByLocale) },
              { label: 'AI cost (USD)', value: `$${data.ai.costUsd.toFixed(4)}` },
              { label: 'QC pass rate', value: `${Math.round(data.qualityChecks.passRate * 100)}%` },
            ].map((c) => (
              <div key={c.label} className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
                <p className="text-sm text-gray-500">{c.label}</p>
                <p className="mt-2 text-2xl font-semibold">{c.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <CountTable title="Articles by status" map={data.articlesByStatus} />
            <CountTable title="Published by locale" map={data.publishedByLocale} />
            <CountTable title="Agent runs by status" map={data.agentRunsByStatus} />
            <CountTable title="Workflow runs by status" map={data.workflowRunsByStatus} />
            <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
              <p className="mb-2 text-sm font-semibold">AI usage</p>
              <ul className="space-y-1 text-sm">
                <li className="flex justify-between">
                  <span className="text-gray-500">Cost (USD)</span>
                  <span className="font-medium">${data.ai.costUsd.toFixed(4)}</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-gray-500">Tokens in</span>
                  <span className="font-medium">{data.ai.tokensInput.toLocaleString()}</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-gray-500">Tokens out</span>
                  <span className="font-medium">{data.ai.tokensOutput.toLocaleString()}</span>
                </li>
              </ul>
            </div>
            <CountTable
              title="Quality checks"
              map={{ passed: data.qualityChecks.passed, failed: data.qualityChecks.failed }}
            />
          </div>

          <p className="mt-6 text-xs text-gray-400">
            Generated {new Date(data.generatedAt).toLocaleString()}
          </p>
        </>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <AdminChrome>
      <AnalyticsInner />
    </AdminChrome>
  );
}
