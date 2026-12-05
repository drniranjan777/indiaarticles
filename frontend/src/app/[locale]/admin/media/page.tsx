'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
  TextInput,
} from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';

interface MediaAsset {
  id: string;
  url: string;
  alt: string | null;
  provider: string | null;
  isMock: boolean;
  licence: string | null;
  usageCount: number;
  createdAt: string;
}

function MediaInner() {
  const { authFetch, hasRole } = useAuth();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<MediaAsset | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const canUpload = hasRole('super_admin', 'admin', 'editor', 'financial_editor');
  const canDelete = hasRole('super_admin', 'admin');

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch('/media');
      if (res.status === 403) return setError('You do not have access to the media library.');
      if (res.ok) {
        const data = await res.json();
        setAssets(data.items ?? []);
        setTotal(data.total ?? 0);
      } else {
        setError(`Could not load media (${res.status}).`);
      }
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setNotice(null);
    setUploading(true);
    let ok = 0;
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append('file', file);
        const res = await authFetch('/media', { method: 'POST', body: form });
        if (res.ok) {
          ok += 1;
        } else {
          const e = await res.json().catch(() => ({}));
          const msg = Array.isArray(e.message) ? e.message.join(', ') : e.message;
          setError(`"${file.name}": ${msg ?? `upload failed (${res.status}).`}`);
        }
      }
      if (ok > 0) {
        setNotice(`Uploaded ${ok} image${ok === 1 ? '' : 's'}.`);
        await load();
      }
    } catch {
      setError('Could not reach the API during upload.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const remove = async (a: MediaAsset) => {
    if (a.usageCount > 0) {
      setError(`Cannot delete: in use by ${a.usageCount} article(s).`);
      return;
    }
    if (!confirm('Delete this image? This cannot be undone.')) return;
    const res = await authFetch(`/media/${a.id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice('Image deleted.');
      await load();
    } else {
      const e = await res.json().catch(() => ({}));
      setError(e.message ?? `Could not delete (${res.status}).`);
    }
  };

  return (
    <div>
      <PageHeader
        title="Media Library"
        subtitle={`${total} image${total === 1 ? '' : 's'} · stored on local disk`}
        action={
          canUpload && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => void onFiles(e.target.files)}
              />
              <Button onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? 'Uploading…' : '+ Upload images'}
              </Button>
            </>
          )
        }
      />
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}

      <Panel>
        {assets.length === 0 ? (
          <EmptyState
            icon="media"
            message={canUpload ? 'No images yet. Upload your first image.' : 'No images yet.'}
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {assets.map((a) => (
              <div
                key={a.id}
                className="group flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white"
              >
                <div className="relative aspect-video overflow-hidden bg-gray-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={a.url}
                    alt={a.alt ?? ''}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  {a.isMock && (
                    <span className="absolute left-1.5 top-1.5">
                      <Badge color="amber">mock</Badge>
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-2.5 text-xs">
                  <p className="line-clamp-2 min-h-[2rem] text-slate-600" title={a.alt ?? ''}>
                    {a.alt || <span className="italic text-slate-400">No alt text</span>}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-1">
                    {a.usageCount > 0 ? (
                      <Badge color="green">in use · {a.usageCount}</Badge>
                    ) : (
                      <Badge color="gray">unused</Badge>
                    )}
                    <div className="flex gap-1">
                      {canUpload && (
                        <button
                          onClick={() => setEditing(a)}
                          className="rounded px-1.5 py-0.5 text-slate-500 hover:bg-gray-100 hover:text-slate-800"
                        >
                          Alt
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => void remove(a)}
                          disabled={a.usageCount > 0}
                          className="rounded px-1.5 py-0.5 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
                          title={a.usageCount > 0 ? 'Used by an article — cannot delete' : 'Delete'}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {editing && (
        <AltEditor
          asset={editing}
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

function AltEditor({
  asset,
  onClose,
  onSaved,
  onError,
}: {
  asset: MediaAsset;
  onClose: () => void;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const { authFetch } = useAuth();
  const [alt, setAlt] = useState(asset.alt ?? '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await authFetch(`/media/${asset.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ alt }),
      });
      if (res.ok) onSaved('Alt text updated.');
      else {
        const e = await res.json().catch(() => ({}));
        onError(e.message ?? `Save failed (${res.status}).`);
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
      title="Edit alt text"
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
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset.url} alt={asset.alt ?? ''} className="max-h-56 w-full object-contain" />
        </div>
        <Field label="Alt text" hint="Describes the image for screen readers and SEO.">
          <TextInput value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Descriptive alt text" />
        </Field>
      </div>
    </Modal>
  );
}

export default function MediaPage() {
  return (
    <AdminChrome>
      <MediaInner />
    </AdminChrome>
  );
}
