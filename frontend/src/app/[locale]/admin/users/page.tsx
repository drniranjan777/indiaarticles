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
  Th,
  Toggle,
} from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';
import { shortDate } from '@/lib/format';

interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
  roles: string[];
  lastLoginAt: string | null;
  createdAt: string;
}
interface RoleInfo {
  name: string;
  description: string | null;
}

const ROLE_LABEL = (r: string) => r.replace(/_/g, ' ');

function UsersInner() {
  const { authFetch, user: me, hasRole } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminUser | 'new' | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [u, r] = await Promise.all([authFetch('/users'), authFetch('/users/roles')]);
      if (u.status === 403) {
        setError('Admins only.');
        return;
      }
      if (u.ok) setUsers(await u.json());
      if (r.ok) setRoles(await r.json());
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const canManage = hasRole('super_admin', 'admin');

  const deactivate = async (u: AdminUser) => {
    if (!confirm(`Deactivate and remove ${u.displayName}? They will no longer be able to sign in.`)) return;
    const res = await authFetch(`/users/${u.id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice(`${u.displayName} deactivated.`);
      await load();
    } else {
      const e = await res.json().catch(() => ({}));
      setError(e.message ?? `Could not deactivate (${res.status}).`);
    }
  };

  return (
    <div>
      <PageHeader
        title="User Management"
        subtitle="Manage team accounts, roles and access"
        action={canManage && <Button onClick={() => setEditing('new')}>+ New User</Button>}
      />
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}

      <Panel pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                <Th>User</Th>
                <Th>Roles</Th>
                <Th>Status</Th>
                <Th>Last login</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    <EmptyState icon="users" message="No users yet." />
                  </td>
                </tr>
              )}
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <Td>
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-crimson text-xs font-bold text-white">
                        {u.displayName.charAt(0).toUpperCase()}
                      </span>
                      <span>
                        <span className="block font-semibold text-slate-800">{u.displayName}</span>
                        <span className="block text-[11px] text-slate-400">{u.email}</span>
                      </span>
                    </div>
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {u.roles.map((r) => (
                        <Badge key={r} color="crimson">
                          {ROLE_LABEL(r)}
                        </Badge>
                      ))}
                      {u.roles.length === 0 && <span className="text-xs text-slate-400">—</span>}
                    </div>
                  </Td>
                  <Td>
                    <Badge color={u.isActive ? 'green' : 'gray'}>{u.isActive ? 'active' : 'inactive'}</Badge>
                  </Td>
                  <Td className="text-slate-500">{u.lastLoginAt ? shortDate(u.lastLoginAt) : 'never'}</Td>
                  <Td className="text-right">
                    {canManage && (
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" onClick={() => setEditing(u)} className="!px-2 !py-1 text-xs">
                          Edit
                        </Button>
                        {u.id !== me?.id && (
                          <Button variant="ghost" onClick={() => void deactivate(u)} className="!px-2 !py-1 text-xs !text-red-600">
                            Remove
                          </Button>
                        )}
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
        <UserEditor
          roles={roles}
          user={editing === 'new' ? null : editing}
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

function UserEditor({
  user,
  roles,
  onClose,
  onSaved,
  onError,
}: {
  user: AdminUser | null;
  roles: RoleInfo[];
  onClose: () => void;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const { authFetch } = useAuth();
  const isNew = !user;
  const [email, setEmail] = useState(user?.email ?? '');
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [password, setPassword] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>(user?.roles ?? []);
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [saving, setSaving] = useState(false);

  const toggleRole = (r: string) =>
    setSelectedRoles((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]));

  const save = async () => {
    setSaving(true);
    try {
      let res: Response;
      if (isNew) {
        res = await authFetch('/users', {
          method: 'POST',
          body: JSON.stringify({ email, displayName, password, roles: selectedRoles }),
        });
      } else {
        const body: Record<string, unknown> = { displayName, roles: selectedRoles, isActive };
        if (password) body.password = password;
        res = await authFetch(`/users/${user!.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      }
      if (res.ok) {
        onSaved(isNew ? 'User created.' : 'User updated.');
      } else {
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
      title={isNew ? 'New User' : `Edit ${user!.displayName}`}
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
        {isNew && (
          <Field label="Email">
            <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="editor@indiaarticles.local" />
          </Field>
        )}
        <Field label="Display name">
          <TextInput value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </Field>
        <Field label={isNew ? 'Password' : 'New password (optional)'} hint="Minimum 8 characters.">
          <TextInput type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </Field>
        <Field label="Roles">
          <div className="flex flex-wrap gap-2">
            {roles.map((r) => (
              <button
                key={r.name}
                type="button"
                onClick={() => toggleRole(r.name)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold capitalize ${
                  selectedRoles.includes(r.name)
                    ? 'border-crimson bg-crimson/10 text-crimson'
                    : 'border-gray-300 text-slate-500 hover:bg-gray-50'
                }`}
              >
                {ROLE_LABEL(r.name)}
              </button>
            ))}
          </div>
        </Field>
        {!isNew && (
          <Field label="Account status">
            <Toggle checked={isActive} onChange={setIsActive} label={isActive ? 'Active' : 'Inactive'} />
          </Field>
        )}
      </div>
    </Modal>
  );
}

export default function UsersPage() {
  return (
    <AdminChrome>
      <UsersInner />
    </AdminChrome>
  );
}
