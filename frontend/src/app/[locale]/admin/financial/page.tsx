'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { useAuth } from '@/lib/auth';

interface ProviderStatus {
  configured: boolean;
  provider: string;
  mode: string;
  note?: string;
}
interface MarketRow {
  exchange: string;
  symbol: string;
  currency: string;
  close: number;
  change: number;
  change_pct: number;
  data_status: string;
  is_mock: boolean;
}
interface Overview {
  regions: Record<string, MarketRow[]>;
  disclaimer: string;
}
interface ReportRow {
  id: string;
  status: string;
  isMock: boolean;
  translations: Array<{ locale: string; headline: string }>;
  qualityChecks: Array<{ passed: boolean }>;
}

function FinancialInner() {
  const { authFetch, hasRole } = useAuth();
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [s, o, r] = await Promise.all([
        authFetch('/markets/provider-status'),
        authFetch('/markets/overview'),
        authFetch('/markets/reports'),
      ]);
      if (s.ok) setStatus(await s.json());
      else if (s.status === 403) setError('Your role cannot view market-data configuration.');
      else if (s.status === 502) setError('The financial engine is unreachable.');
      if (o.ok) setOverview(await o.json());
      if (r.ok) setReports(await r.json());
    } catch {
      setError('Could not reach the API.');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const generate = async () => {
    setGenerating(true);
    setMessage(null);
    setError(null);
    try {
      const res = await authFetch('/markets/reports/generate', { method: 'POST' });
      if (!res.ok) throw new Error(`Generate failed (${res.status})`);
      const results = (await res.json()) as Array<{ created: boolean; status?: string }>;
      const created = results.filter((x) => x.created).length;
      const review = results.filter((x) => x.status === 'in_review').length;
      setMessage(`Generated ${created} report(s)${review ? `, ${review} sent to review` : ''}.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  const headlineOf = (r: ReportRow) =>
    r.translations.find((t) => t.locale === 'en')?.headline ??
    r.translations[0]?.headline ??
    '(untitled)';

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Financial</h1>
        {hasRole('super_admin', 'admin', 'financial_editor') && (
          <button
            type="button"
            onClick={generate}
            disabled={generating}
            className="rounded bg-brand px-3 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {generating ? 'Generating…' : 'Generate reports'}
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

      {status && (
        <div className="mt-4 rounded-lg border border-gray-200 p-4 dark:border-gray-800">
          <p className="text-sm text-gray-500">Market-data provider</p>
          <p className="mt-1 text-lg font-semibold">
            {status.provider}{' '}
            <span
              className={`ml-2 rounded px-2 py-0.5 text-xs ${
                status.mode === 'live'
                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
              }`}
            >
              {status.mode}
            </span>
          </p>
          {status.note && <p className="mt-2 text-xs text-gray-400">{status.note}</p>}
        </div>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Financial reports ({reports.length})</h2>
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500 dark:bg-gray-900">
              <tr>
                <th className="px-3 py-2 font-medium">Headline</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Validation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {reports.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-3 py-6 text-center text-gray-400">
                    No reports yet. Click “Generate reports”.
                  </td>
                </tr>
              )}
              {reports.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-medium">
                    {headlineOf(r)}
                    {r.isMock && <span className="ml-2 text-xs text-amber-600">mock</span>}
                  </td>
                  <td className="px-3 py-2">
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs dark:bg-gray-800">
                      {r.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-gray-500">
                    {r.qualityChecks[0] ? (r.qualityChecks[0].passed ? 'passed' : 'review') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {overview &&
        Object.entries(overview.regions).map(([region, rows]) => (
          <section key={region} className="mt-6">
            <h2 className="mb-2 text-lg font-semibold capitalize">{region}</h2>
            <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-gray-500 dark:bg-gray-900">
                  <tr>
                    <th className="px-3 py-2 font-medium">Index</th>
                    <th className="px-3 py-2 font-medium">Close</th>
                    <th className="px-3 py-2 font-medium">Change %</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {rows.map((r) => (
                    <tr key={`${r.exchange}-${r.symbol}`}>
                      <td className="px-3 py-2 font-medium">
                        {r.symbol} <span className="text-xs text-gray-400">{r.exchange}</span>
                      </td>
                      <td className="px-3 py-2">
                        {r.close.toLocaleString()} {r.currency}
                      </td>
                      <td className={`px-3 py-2 ${r.change_pct >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {r.change_pct >= 0 ? '+' : ''}
                        {r.change_pct.toFixed(2)}%
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-500">
                        {r.data_status}
                        {r.is_mock ? ' · mock' : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

      {overview?.disclaimer && (
        <p className="mt-6 text-xs text-gray-400">{overview.disclaimer}</p>
      )}
    </div>
  );
}

export default function FinancialPage() {
  return (
    <AdminChrome>
      <FinancialInner />
    </AdminChrome>
  );
}
