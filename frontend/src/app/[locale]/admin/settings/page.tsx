'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminChrome } from '@/components/admin/AdminChrome';
import {
  Button,
  EmptyState,
  Field,
  Notice,
  PageHeader,
  Panel,
  TextInput,
  Textarea,
  Toggle,
} from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';

interface Setting {
  key: string;
  value: unknown;
  updatedAt: string;
}
interface Flag {
  key: string;
  isEnabled: boolean;
  description: string | null;
  updatedAt: string;
}

function SettingsInner() {
  const { authFetch, hasRole } = useAuth();
  const [settings, setSettings] = useState<Setting[]>([]);
  const [flags, setFlags] = useState<Flag[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const canManage = hasRole('super_admin', 'admin');

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch('/settings');
      if (res.status === 403) return setError('Admins only.');
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
        setFlags(data.featureFlags);
      } else setError(`Could not load settings (${res.status}).`);
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSetting = async (key: string, raw: string) => {
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      value = raw; // store as plain string if not valid JSON
    }
    const res = await authFetch(`/settings/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify({ value }),
    });
    if (res.ok) {
      setNotice(`Saved "${key}".`);
      await load();
    } else setError(`Could not save "${key}" (${res.status}).`);
  };

  const setFlag = async (key: string, isEnabled: boolean, description?: string) => {
    const res = await authFetch(`/settings/flags/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify({ isEnabled, description }),
    });
    if (res.ok) await load();
    else setError(`Could not update flag "${key}" (${res.status}).`);
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Application settings and feature flags" />
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Feature Flags">
          {flags.length === 0 ? (
            <EmptyState message="No feature flags defined." />
          ) : (
            <ul className="space-y-3">
              {flags.map((f) => (
                <li key={f.key} className="flex items-start justify-between gap-3 border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-semibold text-slate-800">{f.key}</p>
                    {f.description && <p className="text-xs text-slate-500">{f.description}</p>}
                  </div>
                  <Toggle checked={f.isEnabled} onChange={(v) => canManage && void setFlag(f.key, v, f.description ?? undefined)} />
                </li>
              ))}
            </ul>
          )}
          {canManage && <NewFlag onAdd={setFlag} />}
        </Panel>

        <Panel title="Application Settings">
          {settings.length === 0 ? (
            <EmptyState message="No application settings yet." />
          ) : (
            <ul className="space-y-4">
              {settings.map((s) => (
                <SettingRow key={s.key} setting={s} canManage={canManage} onSave={saveSetting} />
              ))}
            </ul>
          )}
          {canManage && <NewSetting onAdd={saveSetting} />}
        </Panel>
      </div>
    </div>
  );
}

function SettingRow({
  setting,
  canManage,
  onSave,
}: {
  setting: Setting;
  canManage: boolean;
  onSave: (key: string, raw: string) => void;
}) {
  const [raw, setRaw] = useState(JSON.stringify(setting.value, null, 2));
  const [dirty, setDirty] = useState(false);
  return (
    <li className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
      <p className="mb-1 font-mono text-sm font-semibold text-slate-800">{setting.key}</p>
      <Textarea
        rows={Math.min(6, raw.split('\n').length)}
        value={raw}
        disabled={!canManage}
        onChange={(e) => {
          setRaw(e.target.value);
          setDirty(true);
        }}
        className="font-mono text-xs"
      />
      {canManage && dirty && (
        <div className="mt-2 flex justify-end">
          <Button
            onClick={() => {
              onSave(setting.key, raw);
              setDirty(false);
            }}
            className="!py-1 text-xs"
          >
            Save
          </Button>
        </div>
      )}
    </li>
  );
}

function NewSetting({ onAdd }: { onAdd: (key: string, raw: string) => void }) {
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  return (
    <div className="mt-4 rounded-lg border border-dashed border-gray-300 p-3">
      <p className="mb-2 text-xs font-semibold text-slate-500">Add setting</p>
      <div className="space-y-2">
        <TextInput placeholder="key.name" value={key} onChange={(e) => setKey(e.target.value)} />
        <Textarea rows={2} placeholder='"value" or {"json": true}' value={value} onChange={(e) => setValue(e.target.value)} className="font-mono text-xs" />
        <div className="flex justify-end">
          <Button
            disabled={!key.trim()}
            onClick={() => {
              onAdd(key.trim(), value);
              setKey('');
              setValue('');
            }}
            className="!py-1 text-xs"
          >
            Add
          </Button>
        </div>
      </div>
    </div>
  );
}

function NewFlag({ onAdd }: { onAdd: (key: string, isEnabled: boolean, description?: string) => void }) {
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  return (
    <div className="mt-4 rounded-lg border border-dashed border-gray-300 p-3">
      <p className="mb-2 text-xs font-semibold text-slate-500">Add feature flag</p>
      <div className="space-y-2">
        <Field label="Key">
          <TextInput placeholder="enable_x" value={key} onChange={(e) => setKey(e.target.value)} />
        </Field>
        <Field label="Description">
          <TextInput value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="flex justify-end">
          <Button
            disabled={!key.trim()}
            onClick={() => {
              onAdd(key.trim(), false, description || undefined);
              setKey('');
              setDescription('');
            }}
            className="!py-1 text-xs"
          >
            Add (disabled)
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AdminChrome>
      <SettingsInner />
    </AdminChrome>
  );
}
