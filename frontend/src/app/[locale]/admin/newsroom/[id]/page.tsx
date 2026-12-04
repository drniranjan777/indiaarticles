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
  summary: string | null;
  body: string | null;
  keyPoints: string[] | null;
}
interface Source {
  id: string;
  url: string;
  publisher: string | null;
  publishedAt: string | null;
}
interface QualityCheck {
  passed: boolean;
  score: number | null;
  checks: Array<{ key: string; passed: boolean; detail: string }> | null;
}
interface ArticleDetail {
  id: string;
  status: string;
  readingTime: number | null;
  category?: { name: string } | null;
  translations: Translation[];
  sources: Source[];
  qualityChecks: QualityCheck[];
  versions: unknown[];
}

function DetailInner() {
  const { authFetch } = useAuth();
  const params = useParams();
  const locale = isLocale(String(params.locale)) ? String(params.locale) : 'en';
  const id = String(params.id);

  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch(`/newsroom/articles/${id}`);
      if (res.ok) setArticle(await res.json());
      else setError(`Could not load article (${res.status}).`);
    } catch {
      setError('Could not reach the API.');
    }
  }, [authFetch, id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
  }
  if (!article) {
    return <p className="text-sm text-gray-500">Loading…</p>;
  }

  const en =
    article.translations.find((t) => t.locale === 'en') ?? article.translations[0];
  const qc = article.qualityChecks[0];

  return (
    <div className="max-w-3xl">
      <Link href={`/${locale}/admin/newsroom`} className="text-sm text-brand hover:underline">
        ← Back to newsroom
      </Link>

      <div className="mt-3 flex items-center gap-3">
        <span className="rounded bg-gray-100 px-2 py-0.5 text-xs dark:bg-gray-800">
          {article.status}
        </span>
        <span className="text-sm text-gray-500">{article.category?.name ?? '—'}</span>
        {article.readingTime && (
          <span className="text-sm text-gray-500">{article.readingTime} min read</span>
        )}
      </div>

      <h1 className="mt-2 text-2xl font-bold">{en?.headline ?? '(untitled)'}</h1>
      {en?.summary && <p className="mt-2 text-gray-600 dark:text-gray-400">{en.summary}</p>}

      {en?.keyPoints && en.keyPoints.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
            Key points
          </h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {en.keyPoints.map((kp, i) => (
              <li key={i}>{kp}</li>
            ))}
          </ul>
        </section>
      )}

      {en?.body && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">Body</h2>
          <div className="whitespace-pre-wrap text-sm leading-relaxed">{en.body}</div>
        </section>
      )}

      <section className="mt-6">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Sources ({article.sources.length})
        </h2>
        <ul className="space-y-1 text-sm">
          {article.sources.map((s) => (
            <li key={s.id}>
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer noopener"
                className="text-brand hover:underline"
              >
                {s.publisher || s.url}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {qc && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
            Quality checks — {qc.passed ? 'passed' : 'needs review'}
            {qc.score != null && ` (${Math.round(qc.score * 100)}%)`}
          </h2>
          <ul className="space-y-1 text-sm">
            {(qc.checks ?? []).map((c) => (
              <li key={c.key} className="flex gap-2">
                <span className={c.passed ? 'text-green-600' : 'text-red-600'}>
                  {c.passed ? '✓' : '✗'}
                </span>
                <span className="font-medium">{c.key}</span>
                <span className="text-gray-500">— {c.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function DraftDetailPage() {
  return (
    <AdminChrome>
      <DetailInner />
    </AdminChrome>
  );
}
