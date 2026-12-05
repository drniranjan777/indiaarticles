'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { Badge, EmptyState, Notice, PageHeader, Panel, Td, Th, Toggle } from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';

interface SeoRow {
  id: string;
  articleId: string;
  locale: string;
  slug: string;
  headline: string;
  hasSeoTitle: boolean;
  hasSeoDescription: boolean;
  titleLength: number;
  descriptionLength: number;
  isPublished: boolean;
  status: string;
  category: string | null;
}

function SeoInner() {
  const { authFetch } = useAuth();
  const params = useParams();
  const locale = String(params.locale ?? 'en');
  const [rows, setRows] = useState<SeoRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [onlyIssues, setOnlyIssues] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch('/articles/seo/overview');
      if (res.status === 403) return setError('You do not have access to SEO data.');
      if (res.ok) setRows(await res.json());
      else setError(`Could not load SEO overview (${res.status}).`);
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasIssue = (r: SeoRow) =>
    !r.hasSeoTitle || !r.hasSeoDescription || r.titleLength > 60 || r.descriptionLength > 160;
  const visible = onlyIssues ? rows.filter(hasIssue) : rows;
  const issues = rows.filter(hasIssue).length;

  const lenBadge = (len: number, max: number) => {
    if (len === 0) return <Badge color="red">missing</Badge>;
    if (len > max) return <Badge color="amber">{len} (long)</Badge>;
    return <Badge color="green">{len}</Badge>;
  };

  return (
    <div>
      <PageHeader
        title="SEO Manager"
        subtitle={`${rows.length} translation(s) · ${issues} need attention`}
        action={<Toggle checked={onlyIssues} onChange={setOnlyIssues} label="Only issues" />}
      />
      {error && <Notice kind="error">{error}</Notice>}

      <Panel pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                <Th>Headline</Th>
                <Th>Locale</Th>
                <Th className="text-center">SEO title</Th>
                <Th className="text-center">SEO description</Th>
                <Th className="text-center">Live</Th>
                <Th className="text-right">Fix</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visible.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState icon="seo" message={rows.length === 0 ? 'No translations yet.' : 'No SEO issues — all good!'} />
                  </td>
                </tr>
              )}
              {visible.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <Td>
                    <span className="font-semibold text-slate-800">{r.headline}</span>
                    {r.category && <span className="ml-2 text-[11px] text-slate-400">{r.category}</span>}
                  </Td>
                  <Td>
                    <Badge color="blue">{r.locale.toUpperCase()}</Badge>
                  </Td>
                  <Td className="text-center">{lenBadge(r.titleLength, 60)}</Td>
                  <Td className="text-center">{lenBadge(r.descriptionLength, 160)}</Td>
                  <Td className="text-center">
                    <Badge color={r.isPublished ? 'green' : 'gray'}>{r.isPublished ? 'yes' : 'no'}</Badge>
                  </Td>
                  <Td className="text-right">
                    <Link href={`/${locale}/admin/articles/${r.articleId}`} className="text-xs font-semibold text-crimson hover:underline">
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

export default function SeoPage() {
  return (
    <AdminChrome>
      <SeoInner />
    </AdminChrome>
  );
}
