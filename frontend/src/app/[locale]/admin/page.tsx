'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { useAuth } from '@/lib/auth';

interface StatusInfo {
  provider: string;
  isMock: boolean;
  selectionThreshold: number;
  costBudgetUsd: number;
}

function DashboardInner() {
  const { authFetch, hasRole } = useAuth();
  const [status, setStatus] = useState<StatusInfo | null>(null);
  const [articleCount, setArticleCount] = useState<number | null>(null);
  const [researchCount, setResearchCount] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [s, a, r] = await Promise.all([
        authFetch('/newsroom/status'),
        authFetch('/newsroom/articles'),
        authFetch('/newsroom/research'),
      ]);
      if (s.ok) setStatus(await s.json());
      if (a.ok) setArticleCount(((await a.json()) as unknown[]).length);
      if (r.ok) setResearchCount(((await r.json()) as unknown[]).length);
      if (!s.ok && !a.ok) setError('Could not reach the API. Is the backend running?');
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const runCycle = async () => {
    setRunning(true);
    setMessage(null);
    setError(null);
    try {
      const res = await authFetch('/newsroom/run', { method: 'POST' });
      if (!res.ok) throw new Error(`Run failed (${res.status})`);
      const report = await res.json();
      setMessage(`Cycle complete: ${report.drafts?.length ?? 0} draft(s) produced.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const cards = [
    { label: 'Drafts / articles', value: articleCount ?? '—' },
    { label: 'Research items', value: researchCount ?? '—' },
    { label: 'AI provider', value: status ? `${status.provider}${status.isMock ? ' (mock)' : ''}` : '—' },
    { label: 'Selection threshold', value: status ? status.selectionThreshold.toFixed(2) : '—' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        {hasRole('super_admin', 'admin') && (
          <button
            type="button"
            onClick={runCycle}
            disabled={running}
            className="rounded bg-brand px-3 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {running ? 'Running…' : 'Run newsroom cycle'}
          </button>
        )}
      </div>

      {status?.isMock && (
        <p className="mt-3 rounded bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          Mock AI provider active — content is for local development only and is never
          auto-published. Set <code>AI_API_KEY</code> to use live web-search research.
        </p>
      )}
      {message && (
        <p className="mt-3 rounded bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold">{card.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminChrome>
      <DashboardInner />
    </AdminChrome>
  );
}
