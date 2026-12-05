'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { EmptyState, Notice, PageHeader, Panel, StatusBadge, Td, Th } from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';

const LOCALES = ['en', 'hi', 'te'] as const;
const LOCALE_NAME: Record<string, string> = { en: 'English', hi: 'हिन्दी', te: 'తెలుగు' };

interface LocaleState {
  exists: boolean;
  hasBody: boolean;
  isPublished: boolean;
}
interface CoverageRow {
  id: string;
  headline: string;
  category: string | null;
  status: string;
  locales: Record<string, LocaleState>;
}

function Cell({ state }: { state: LocaleState }) {
  if (!state.exists)
    return <span className="inline-block rounded px-2 py-0.5 text-[11px] font-semibold bg-gray-100 text-slate-400">missing</span>;
  if (state.isPublished)
    return <span className="inline-block rounded px-2 py-0.5 text-[11px] font-semibold bg-green-100 text-green-700">published</span>;
  if (state.hasBody)
    return <span className="inline-block rounded px-2 py-0.5 text-[11px] font-semibold bg-blue-100 text-blue-700">drafted</span>;
  return <span className="inline-block rounded px-2 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-700">stub</span>;
}

function TranslationsInner() {
  const { authFetch } = useAuth();
  const params = useParams();
  const locale = String(params.locale ?? 'en');
  const [rows, setRows] = useState<CoverageRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch('/articles/translations/coverage');
      if (res.status === 403) return setError('You do not have access to translations.');
      if (res.ok) setRows(await res.json());
      else setError(`Could not load coverage (${res.status}).`);
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = LOCALES.map((l) => ({
    locale: l,
    published: rows.filter((r) => r.locales[l]?.isPublished).length,
  }));

  return (
    <div>
      <PageHeader title="Translation Manager" subtitle={`${rows.length} article(s) across ${LOCALES.length} locales`} />
      {error && <Notice kind="error">{error}</Notice>}

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {totals.map((t) => (
          <div key={t.locale} className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">{LOCALE_NAME[t.locale]} published</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {t.published}
              <span className="text-sm font-normal text-slate-400"> / {rows.length}</span>
            </p>
          </div>
        ))}
      </div>

      <Panel pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                <Th>Article</Th>
                <Th>Status</Th>
                {LOCALES.map((l) => (
                  <Th key={l} className="text-center">
                    {l.toUpperCase()}
                  </Th>
                ))}
                <Th className="text-right">Edit</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState icon="translate" message="No articles yet." />
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <Td>
                    <span className="font-semibold text-slate-800">{r.headline}</span>
                    {r.category && <span className="ml-2 text-[11px] text-slate-400">{r.category}</span>}
                  </Td>
                  <Td>
                    <StatusBadge status={r.status} />
                  </Td>
                  {LOCALES.map((l) => (
                    <Td key={l} className="text-center">
                      <Cell state={r.locales[l] ?? { exists: false, hasBody: false, isPublished: false }} />
                    </Td>
                  ))}
                  <Td className="text-right">
                    <Link href={`/${locale}/admin/articles/${r.id}`} className="text-xs font-semibold text-crimson hover:underline">
                      Edit →
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

export default function TranslationsPage() {
  return (
    <AdminChrome>
      <TranslationsInner />
    </AdminChrome>
  );
}
