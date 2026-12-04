'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { useAuth } from '@/lib/auth';
import { isLocale } from '@/lib/i18n';

interface Translation {
  locale: string;
  headline: string;
}
interface ArticleRow {
  id: string;
  status: string;
  createdAt: string;
  category?: { name: string } | null;
  translations: Translation[];
  sources: unknown[];
  qualityChecks: Array<{ passed: boolean; score: number | null }>;
}
interface ResearchRow {
  id: string;
  title: string;
  status: string;
  overallScore: number | null;
  provider: string;
  isMock: boolean;
  publisher?: string | null;
}

function badge(status: string): string {
  const map: Record<string, string> = {
    approved: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    in_review: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
    verified: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    duplicate: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
    rejected: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
    drafted: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
    selected: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  };
  return map[status] ?? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300';
}

function NewsroomInner() {
  const { authFetch, hasRole } = useAuth();
  const params = useParams();
  const locale = isLocale(String(params.locale)) ? String(params.locale) : 'en';

  const [articles, setArticles] = useState<ArticleRow[]>([]);
  const [research, setResearch] = useState<ResearchRow[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [a, r] = await Promise.all([
        authFetch('/newsroom/articles'),
        authFetch('/newsroom/research'),
      ]);
      if (a.ok) setArticles(await a.json());
      if (r.ok) setResearch(await r.json());
      if (!a.ok && !r.ok) setError('Could not reach the API. Is the backend running?');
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

  const headlineOf = (row: ArticleRow) =>
    row.translations.find((t) => t.locale === 'en')?.headline ??
    row.translations[0]?.headline ??
    '(untitled)';

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">AI Newsroom</h1>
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

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Drafts ({articles.length})</h2>
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500 dark:bg-gray-900">
              <tr>
                <th className="px-3 py-2 font-medium">Headline</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">QC</th>
                <th className="px-3 py-2 font-medium">Sources</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {articles.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-gray-400">
                    No drafts yet. Run a newsroom cycle to generate some.
                  </td>
                </tr>
              )}
              {articles.map((row) => {
                const qc = row.qualityChecks[0];
                return (
                  <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                    <td className="px-3 py-2">
                      <Link
                        href={`/${locale}/admin/newsroom/${row.id}`}
                        className="font-medium text-brand hover:underline"
                      >
                        {headlineOf(row)}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-gray-500">{row.category?.name ?? '—'}</td>
                    <td className="px-3 py-2">
                      <span className={`rounded px-2 py-0.5 text-xs ${badge(row.status)}`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-500">
                      {qc ? (qc.passed ? 'pass' : 'review') : '—'}
                    </td>
                    <td className="px-3 py-2 text-gray-500">{row.sources.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Research queue ({research.length})</h2>
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500 dark:bg-gray-900">
              <tr>
                <th className="px-3 py-2 font-medium">Title</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Score</th>
                <th className="px-3 py-2 font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {research.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-gray-400">
                    No research items yet.
                  </td>
                </tr>
              )}
              {research.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                  <td className="px-3 py-2">
                    {row.title}
                    {row.isMock && <span className="ml-2 text-xs text-amber-600">mock</span>}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`rounded px-2 py-0.5 text-xs ${badge(row.status)}`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-gray-500">
                    {row.overallScore != null ? row.overallScore.toFixed(2) : '—'}
                  </td>
                  <td className="px-3 py-2 text-gray-500">{row.publisher ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function NewsroomPage() {
  return (
    <AdminChrome>
      <NewsroomInner />
    </AdminChrome>
  );
}
