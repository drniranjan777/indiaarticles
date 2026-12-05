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
  Td,
  TextInput,
  Textarea,
  Th,
  Toggle,
} from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';
import { categoryColor } from '@/lib/categories';

interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isActive: boolean;
  isPaused: boolean;
  sortOrder: number;
  dailyTarget: number;
  articleCount: number;
}

function CategoriesInner() {
  const { authFetch, hasRole } = useAuth();
  const [cats, setCats] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const canManage = hasRole('super_admin', 'admin');

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch('/categories');
      if (res.status === 403) return setError('You do not have access to categories.');
      if (res.ok) setCats(await res.json());
      else setError(`Could not load categories (${res.status}).`);
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (c: Category) => {
    if (!confirm(`Delete category "${c.name}"? This cannot be undone.`)) return;
    const res = await authFetch(`/categories/${c.id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice(`Deleted "${c.name}".`);
      await load();
    } else {
      const e = await res.json().catch(() => ({}));
      setError(e.message ?? `Could not delete (${res.status}).`);
    }
  };

  return (
    <div>
      <PageHeader
        title="Category Management"
        subtitle="Sections, publishing targets and visibility"
        action={canManage && <Button onClick={() => setEditing('new')}>+ New Category</Button>}
      />
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}

      <Panel pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                <Th>Category</Th>
                <Th>Slug</Th>
                <Th className="text-center">Articles</Th>
                <Th className="text-center">Daily target</Th>
                <Th className="text-center">Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {cats.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState icon="category" message="No categories yet." />
                  </td>
                </tr>
              )}
              {cats.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <Td>
                    <span className="flex items-center gap-2 font-semibold text-slate-800">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: categoryColor(c.slug) }} />
                      {c.name}
                    </span>
                  </Td>
                  <Td className="font-mono text-xs text-slate-500">{c.slug}</Td>
                  <Td className="text-center tabular-nums">{c.articleCount}</Td>
                  <Td className="text-center tabular-nums">{c.dailyTarget}</Td>
                  <Td className="text-center">
                    {c.isPaused ? (
                      <Badge color="amber">paused</Badge>
                    ) : c.isActive ? (
                      <Badge color="green">active</Badge>
                    ) : (
                      <Badge color="gray">inactive</Badge>
                    )}
                  </Td>
                  <Td className="text-right">
                    {canManage && (
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" onClick={() => setEditing(c)} className="!px-2 !py-1 text-xs">
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => void remove(c)}
                          className="!px-2 !py-1 text-xs !text-red-600"
                        >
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
        <CategoryEditor
          category={editing === 'new' ? null : editing}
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

function CategoryEditor({
  category,
  onClose,
  onSaved,
  onError,
}: {
  category: Category | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const { authFetch } = useAuth();
  const isNew = !category;
  const [name, setName] = useState(category?.name ?? '');
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [sortOrder, setSortOrder] = useState(category?.sortOrder ?? 0);
  const [dailyTarget, setDailyTarget] = useState(category?.dailyTarget ?? 1);
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [isPaused, setIsPaused] = useState(category?.isPaused ?? false);
  const [saving, setSaving] = useState(false);

  const slugify = (v: string) =>
    v
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const save = async () => {
    setSaving(true);
    try {
      const body = { name, slug, description, sortOrder, dailyTarget, isActive, isPaused };
      const res = isNew
        ? await authFetch('/categories', { method: 'POST', body: JSON.stringify(body) })
        : await authFetch(`/categories/${category!.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      if (res.ok) onSaved(isNew ? 'Category created.' : 'Category updated.');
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
      title={isNew ? 'New Category' : `Edit ${category!.name}`}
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
          <TextInput
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (isNew && (!slug || slug === slugify(name))) setSlug(slugify(e.target.value));
            }}
          />
        </Field>
        <Field label="Slug" hint="Lowercase, words separated by hyphens.">
          <TextInput value={slug} onChange={(e) => setSlug(slugify(e.target.value))} placeholder="india-news" />
        </Field>
        <Field label="Description">
          <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Sort order">
            <TextInput type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
          </Field>
          <Field label="Daily target" hint="Articles/day for the AI newsroom.">
            <TextInput type="number" min={0} value={dailyTarget} onChange={(e) => setDailyTarget(Number(e.target.value))} />
          </Field>
        </div>
        <div className="flex gap-6">
          <Toggle checked={isActive} onChange={setIsActive} label="Active" />
          <Toggle checked={isPaused} onChange={setIsPaused} label="Pause AI generation" />
        </div>
      </div>
    </Modal>
  );
}

export default function CategoriesPage() {
  return (
    <AdminChrome>
      <CategoriesInner />
    </AdminChrome>
  );
}
