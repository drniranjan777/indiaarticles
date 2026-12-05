'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminChrome } from '@/components/admin/AdminChrome';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Modal,
  Notice,
  PageHeader,
  Panel,
  Select,
  Td,
  TextInput,
  Th,
  Toggle,
} from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';

const SOURCE_TYPES = [
  'ai_web_search',
  'official_site',
  'regulator',
  'company_announcement',
  'press_release',
  'rss',
  'other',
] as const;

interface NewsSource {
  id: string;
  name: string;
  domain: string | null;
  sourceType: string;
  trustScore: number;
  isEnabled: boolean;
  usageCount: number;
}

const label = (t: string) => t.replace(/_/g, ' ');

function SourcesInner() {
  const { authFetch, hasRole } = useAuth();
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<NewsSource | 'new' | null>(null);
  const canManage = hasRole('super_admin', 'admin');

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch('/news-sources');
      if (res.status === 403) return setError('You do not have access to news sources.');
      if (res.ok) setSources(await res.json());
      else setError(`Could not load sources (${res.status}).`);
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (s: NewsSource) => {
    if (!confirm(`Delete source "${s.name}"? Existing references will be detached.`)) return;
    const res = await authFetch(`/news-sources/${s.id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice(`Deleted "${s.name}".`);
      await load();
    } else setError(`Could not delete (${res.status}).`);
  };

  return (
    <div>
      <PageHeader
        title="News Sources"
        subtitle="Trusted publishers and feeds the newsroom may cite"
        action={canManage && <Button onClick={() => setEditing('new')}>+ New Source</Button>}
      />
      <Notice kind="info">
        News research is AI web-search grounded — sources here set trust and licensing for citations, not a
        third-party news feed.
      </Notice>
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}

      <Panel pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                <Th>Name</Th>
                <Th>Domain</Th>
                <Th>Type</Th>
                <Th className="text-center">Trust</Th>
                <Th className="text-center">Used</Th>
                <Th className="text-center">Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sources.length === 0 && (
                <tr>
                  <td colSpan={7}>
                    <EmptyState icon="sources" message="No news sources yet." />
                  </td>
                </tr>
              )}
              {sources.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <Td className="font-semibold text-slate-800">{s.name}</Td>
                  <Td className="font-mono text-xs text-slate-500">{s.domain ?? '—'}</Td>
                  <Td>
                    <Badge color="blue">{label(s.sourceType)}</Badge>
                  </Td>
                  <Td className="text-center tabular-nums">{Math.round(s.trustScore * 100)}%</Td>
                  <Td className="text-center tabular-nums">{s.usageCount}</Td>
                  <Td className="text-center">
                    <Badge color={s.isEnabled ? 'green' : 'gray'}>{s.isEnabled ? 'enabled' : 'disabled'}</Badge>
                  </Td>
                  <Td className="text-right">
                    {canManage && (
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" onClick={() => setEditing(s)} className="!px-2 !py-1 text-xs">
                          Edit
                        </Button>
                        <Button variant="ghost" onClick={() => void remove(s)} className="!px-2 !py-1 text-xs !text-red-600">
                          Delete
                        </Button>
                      </div>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {editing && (
        <SourceEditor
          source={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(msg) => {
            setEditing(null);
            setNotice(msg);
            void load();
          }}
          onError={setError}
        />
      )}
    </div>
  );
}

function SourceEditor({
  source,
  onClose,
  onSaved,
  onError,
}: {
  source: NewsSource | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const { authFetch } = useAuth();
  const isNew = !source;
  const [name, setName] = useState(source?.name ?? '');
  const [domain, setDomain] = useState(source?.domain ?? '');
  const [sourceType, setSourceType] = useState(source?.sourceType ?? 'ai_web_search');
  const [trustScore, setTrustScore] = useState(source ? Math.round(source.trustScore * 100) : 50);
  const [isEnabled, setIsEnabled] = useState(source?.isEnabled ?? true);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const body = {
        name,
        domain: domain || undefined,
        sourceType,
        trustScore: Math.min(1, Math.max(0, trustScore / 100)),
        isEnabled,
      };
      const res = isNew
        ? await authFetch('/news-sources', { method: 'POST', body: JSON.stringify(body) })
        : await authFetch(`/news-sources/${source!.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      if (res.ok) onSaved(isNew ? 'Source added.' : 'Source updated.');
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

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'New Source' : `Edit ${source!.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Press Information Bureau" />
        </Field>
        <Field label="Domain" hint="Unique. Leave blank if not domain-bound.">
          <TextInput value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="pib.gov.in" />
        </Field>
        <Field label="Source type">
          <Select value={sourceType} onChange={(e) => setSourceType(e.target.value)}>
            {SOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {label(t)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={`Trust score — ${trustScore}%`}>
          <input
            type="range"
            min={0}
            max={100}
            value={trustScore}
            onChange={(e) => setTrustScore(Number(e.target.value))}
            className="w-full accent-crimson"
          />
        </Field>
        <Toggle checked={isEnabled} onChange={setIsEnabled} label="Enabled" />
      </div>
    </Modal>
  );
}

export default function SourcesPage() {
  return (
    <AdminChrome>
      <SourcesInner />
    </AdminChrome>
  );
}
