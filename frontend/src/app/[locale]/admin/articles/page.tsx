'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { Badge, Button, EmptyState, Notice, PageHeader, Panel, Select, StatusBadge, Td, TextInput, Th } from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';
import { shortDate } from '@/lib/format';

interface ArticleItem {
  id: string;
  headline: string;
  slug: string | null;
  status: string;
  category: string | null;
  categorySlug: string | null;
  isMock: boolean;
  publishedAt: string | null;
  updatedAt: string;
  locales: string[];
  publishedLocales: string[];
  sourceCount: number;
}
interface Category {
  id: string;
  name: string;
}

const STATUSES = ['', 'draft', 'in_review', 'approved', 'scheduled', 'published', 'rejected', 'archived'];

function ArticlesInner() {
  const { authFetch, hasRole } = useAuth();
  const params = useParams();
  const locale = String(params.locale ?? 'en');
  const [items, setItems] = useState<ArticleItem[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const canEdit = hasRole('super_admin', 'admin', 'editor');
  const canDelete = hasRole('super_admin', 'admin');

  const load = useCallback(async () => {
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (status) qs.set('status', status);
      if (categoryId) qs.set('categoryId', categoryId);
      if (q) qs.set('q', q);
      const res = await authFetch(`/articles?${qs.toString()}`);
      if (res.status === 403) return setError('You do not have access to articles.');
      if (res.ok) {
        const data = await res.json();
        setItems(data.items);
        setTotal(data.total);
      } else setError(`Could not load articles (${res.status}).`);
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch, status, categoryId, q]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void authFetch('/categories')
      .then((r) => (r.ok ? r.json() : []))
      .then(setCategories)
      .catch(() => {});
  }, [authFetch]);

  const quickStatus = async (a: ArticleItem, next: string) => {
    const res = await authFetch(`/articles/${a.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
    if (res.ok) {
      setNotice(`"${a.headline}" → ${next}.`);
      await load();
    } else {
      const e = await res.json().catch(() => ({}));
      setError(e.message ?? `Could not update status (${res.status}).`);
    }
  };

  const remove = async (a: ArticleItem) => {
    if (!confirm(`Archive & remove "${a.headline}"? It will be unpublished and hidden.`)) return;
    const res = await authFetch(`/articles/${a.id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice('Article archived.');
      await load();
    } else setError(`Could not remove (${res.status}).`);
  };

  return (
    <div>
      <PageHeader title="Article Management" subtitle={`${total} article(s)`} />
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}

      <Panel className="mb-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[180px]">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Search headline</span>
            <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-slate-600">Status</span>
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === '' ? 'All statuses' : s.replace('_', ' ')}
                </option>
              ))}
            </Select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-slate-600">Category</span>
            <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </Panel>

      <Panel pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                <Th>Headline</Th>
                <Th>Category</Th>
                <Th>Status</Th>
                <Th>Locales</Th>
                <Th>Updated</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState icon="article" message="No articles match. Run a newsroom cycle to generate drafts." />
                  </td>
                </tr>
              )}
              {items.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <Td>
                    <Link href={`/${locale}/admin/articles/${a.id}`} className="font-semibold text-slate-800 hover:text-crimson">
                      {a.headline}
                    </Link>
                    {a.isMock && (
                      <span className="ml-2">
                        <Badge color="amber">sample</Badge>
                      </span>
                    )}
                  </Td>
                  <Td className="text-slate-600">{a.category ?? '—'}</Td>
                  <Td>
                    <StatusBadge status={a.status} />
                  </Td>
                  <Td>
                    <div className="flex gap-1">
                      {a.locales.map((l) => (
                        <span
                          key={l}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            a.publishedLocales.includes(l) ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-slate-500'
                          }`}
                        >
                          {l}
                        </span>
                      ))}
                      {a.locales.length === 0 && <span className="text-xs text-slate-400">—</span>}
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap text-slate-500">{shortDate(a.updatedAt)}</Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link href={`/${locale}/admin/articles/${a.id}`}>
                        <Button variant="ghost" className="!px-2 !py-1 text-xs">
                          Open
                        </Button>
                      </Link>
                      {canEdit && a.status !== 'published' && (
                        <Button variant="ghost" onClick={() => void quickStatus(a, 'published')} className="!px-2 !py-1 text-xs !text-green-700">
                          Publish
                        </Button>
                      )}
                      {canEdit && a.status === 'published' && (
                        <Button variant="ghost" onClick={() => void quickStatus(a, 'draft')} className="!px-2 !py-1 text-xs">
                          Unpublish
                        </Button>
                      )}
                      {canDelete && (
                        <Button variant="ghost" onClick={() => void remove(a)} className="!px-2 !py-1 text-xs !text-red-600">
                          Remove
                        </Button>
                      )}
                    </div>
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

export default function ArticlesPage() {
  return (
    <AdminChrome>
      <ArticlesInner />
    </AdminChrome>
  );
}
