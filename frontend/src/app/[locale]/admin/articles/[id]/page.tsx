'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { Badge, Button, Field, Notice, PageHeader, Panel, Select, StatusBadge, TextInput, Textarea, Toggle } from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';

const LOCALES = ['en', 'hi', 'te'] as const;
type LocaleCode = (typeof LOCALES)[number];
const LOCALE_NAME: Record<LocaleCode, string> = { en: 'English', hi: 'हिन्दी', te: 'తెలుగు' };
const STATUSES = ['draft', 'in_review', 'approved', 'scheduled', 'published', 'rejected', 'archived'];

interface Translation {
  id: string;
  locale: string;
  slug: string;
  headline: string;
  summary: string | null;
  body: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  isPublished: boolean;
}
interface ArticleDetail {
  id: string;
  status: string;
  isMock: boolean;
  publishedAt: string | null;
  category: { id: string; name: string; slug: string } | null;
  translations: Translation[];
  sources: Array<{ id: string; url: string; publisher: string | null; publishedAt: string | null }>;
  latestQualityCheck: { passed: boolean; score: number | null } | null;
}

function EditorInner() {
  const { authFetch, hasRole } = useAuth();
  const params = useParams();
  const locale = String(params.locale ?? 'en');
  const id = String(params.id);
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [tab, setTab] = useState<LocaleCode>('en');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const canEdit = hasRole('super_admin', 'admin', 'editor');

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch(`/articles/${id}`);
      if (res.status === 404) return setError('Article not found.');
      if (res.status === 403) return setError('You do not have access to this article.');
      if (res.ok) setArticle(await res.json());
      else setError(`Could not load article (${res.status}).`);
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch, id]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeStatus = async (next: string) => {
    const res = await authFetch(`/articles/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
    if (res.ok) {
      setNotice(`Status changed to ${next}.`);
      await load();
    } else {
      const e = await res.json().catch(() => ({}));
      setError(e.message ?? `Could not change status (${res.status}).`);
    }
  };

  if (error && !article) {
    return (
      <div>
        <Notice kind="error">{error}</Notice>
        <Link href={`/${locale}/admin/articles`} className="text-sm font-semibold text-crimson">
          ← Back to articles
        </Link>
      </div>
    );
  }
  if (!article) return <p className="text-sm text-slate-500">Loading…</p>;

  const current = article.translations.find((t) => t.locale === tab) ?? null;

  return (
    <div>
      <div className="mb-2">
        <Link href={`/${locale}/admin/articles`} className="text-sm font-semibold text-crimson">
          ← Back to articles
        </Link>
      </div>
      <PageHeader
        title={article.translations.find((t) => t.locale === 'en')?.headline ?? '(untitled)'}
        subtitle={article.category?.name ?? undefined}
        action={
          <div className="flex items-center gap-2">
            <StatusBadge status={article.status} />
            {article.isMock && <Badge color="amber">sample</Badge>}
          </div>
        }
      />
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel pad={false}>
            <div className="flex gap-1 border-b border-gray-100 px-3 pt-3">
              {LOCALES.map((l) => {
                const t = article.translations.find((x) => x.locale === l);
                return (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setTab(l)}
                    className={`rounded-t-lg px-3 py-2 text-sm font-semibold ${
                      tab === l ? 'bg-crimson text-white' : 'text-slate-500 hover:bg-gray-100'
                    }`}
                  >
                    {LOCALE_NAME[l]}
                    {t?.isPublished && <span className="ml-1 text-[10px]">●</span>}
                  </button>
                );
              })}
            </div>
            <div className="p-4">
              <TranslationForm
                key={tab}
                articleId={id}
                locale={tab}
                translation={current}
                canEdit={canEdit}
                onSaved={(msg) => {
                  setNotice(msg);
                  void load();
                }}
                onError={setError}
              />
            </div>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Status & Publishing">
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Current</span>
                <StatusBadge status={article.status} />
              </div>
              {canEdit && (
                <Select value={article.status} onChange={(e) => void changeStatus(e.target.value)}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('_', ' ')}
                    </option>
                  ))}
                </Select>
              )}
              {canEdit && article.status !== 'published' && (
                <Button className="w-full justify-center" onClick={() => void changeStatus('published')}>
                  Publish now
                </Button>
              )}
              {canEdit && article.status === 'published' && (
                <Button variant="ghost" className="w-full justify-center" onClick={() => void changeStatus('draft')}>
                  Unpublish
                </Button>
              )}
              <p className="text-[11px] text-slate-400">
                Publishing makes locales with a body publicly visible. A locale also needs its own “Published”
                toggle on.
              </p>
            </div>
          </Panel>

          {article.latestQualityCheck && (
            <Panel title="Latest Quality Check">
              <div className="flex items-center justify-between text-sm">
                <Badge color={article.latestQualityCheck.passed ? 'green' : 'red'}>
                  {article.latestQualityCheck.passed ? 'Passed' : 'Failed'}
                </Badge>
                {article.latestQualityCheck.score != null && (
                  <span className="font-semibold text-slate-700">{Math.round(article.latestQualityCheck.score * 100)}%</span>
                )}
              </div>
            </Panel>
          )}

          <Panel title={`Sources (${article.sources.length})`}>
            {article.sources.length === 0 ? (
              <p className="text-xs text-slate-400">No sources recorded.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {article.sources.map((s) => (
                  <li key={s.id}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-all text-crimson hover:underline">
                      {s.publisher ?? s.url}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function TranslationForm({
  articleId,
  locale,
  translation,
  canEdit,
  onSaved,
  onError,
}: {
  articleId: string;
  locale: string;
  translation: Translation | null;
  canEdit: boolean;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const { authFetch } = useAuth();
  const [headline, setHeadline] = useState(translation?.headline ?? '');
  const [slug, setSlug] = useState(translation?.slug ?? '');
  const [summary, setSummary] = useState(translation?.summary ?? '');
  const [body, setBody] = useState(translation?.body ?? '');
  const [seoTitle, setSeoTitle] = useState(translation?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(translation?.seoDescription ?? '');
  const [isPublished, setIsPublished] = useState(translation?.isPublished ?? false);
  const [saving, setSaving] = useState(false);

  const slugify = (v: string) =>
    v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  const save = async () => {
    setSaving(true);
    try {
      const res = await authFetch(`/articles/${articleId}/translations/${locale}`, {
        method: 'PUT',
        body: JSON.stringify({ headline, slug, summary, body, seoTitle, seoDescription, isPublished }),
      });
      if (res.ok) onSaved(`${locale.toUpperCase()} translation saved.`);
      else {
        const e = await res.json().catch(() => ({}));
        onError(Array.isArray(e.message) ? e.message.join(', ') : e.message ?? `Save failed (${res.status}).`);
      }
    } catch {
      onError('Could not reach the API.');
    } finally {
      setSaving(false);
    }
  };

  const titleLen = (seoTitle || headline).length;
  const descLen = (seoDescription || summary).length;

  return (
    <div className="space-y-4">
      {!translation && <Notice kind="info">No {locale.toUpperCase()} translation yet — fill in the fields to create one.</Notice>}
      <Field label="Headline">
        <TextInput
          value={headline}
          disabled={!canEdit}
          onChange={(e) => {
            setHeadline(e.target.value);
            if (!translation && (!slug || slug === slugify(headline))) setSlug(slugify(e.target.value));
          }}
        />
      </Field>
      <Field label="Slug" hint="Unique per locale.">
        <TextInput value={slug} disabled={!canEdit} onChange={(e) => setSlug(slugify(e.target.value))} />
      </Field>
      <Field label="Summary">
        <Textarea rows={2} value={summary} disabled={!canEdit} onChange={(e) => setSummary(e.target.value)} />
      </Field>
      <Field label="Body">
        <Textarea rows={10} value={body} disabled={!canEdit} onChange={(e) => setBody(e.target.value)} className="font-mono text-xs" />
      </Field>

      <div className="rounded-lg border border-gray-200 p-3">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">SEO</p>
        <div className="space-y-3">
          <Field label={`SEO title — ${titleLen} chars`} hint={titleLen > 60 ? 'Over 60 chars may be truncated in search.' : 'Aim for ≤ 60 characters.'}>
            <TextInput value={seoTitle} disabled={!canEdit} onChange={(e) => setSeoTitle(e.target.value)} placeholder={headline} />
          </Field>
          <Field
            label={`SEO description — ${descLen} chars`}
            hint={descLen > 160 ? 'Over 160 chars may be truncated.' : 'Aim for ≤ 160 characters.'}
          >
            <Textarea rows={2} value={seoDescription} disabled={!canEdit} onChange={(e) => setSeoDescription(e.target.value)} placeholder={summary} />
          </Field>
        </div>
      </div>

      {canEdit && (
        <div className="flex items-center justify-between">
          <Toggle checked={isPublished} onChange={setIsPublished} label="Published (this locale)" />
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save translation'}
          </Button>
        </div>
      )}
    </div>
  );
}

export default function ArticleEditorPage() {
  return (
    <AdminChrome>
      <EditorInner />
    </AdminChrome>
  );
}
