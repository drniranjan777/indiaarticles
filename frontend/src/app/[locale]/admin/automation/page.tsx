'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { useAuth } from '@/lib/auth';

interface Schedule {
  key: string;
  name: string;
  cron: string;
  timezone: string;
  status: 'active' | 'paused';
  nextRunAt: string | null;
}
interface WorkflowRun {
  id: string;
  status: string;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
}

function AutomationInner() {
  const { authFetch, hasRole } = useAuth();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [s, r] = await Promise.all([
        authFetch('/automation/schedules'),
        authFetch('/automation/runs'),
      ]);
      if (s.ok) setSchedules(await s.json());
      else if (s.status === 403) setError('Admins only.');
      if (r.ok) setRuns(await r.json());
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const runPipeline = async () => {
    setRunning(true);
    setMessage(null);
    setError(null);
    try {
      const res = await authFetch('/automation/run', { method: 'POST' });
      if (!res.ok) throw new Error(`Run failed (${res.status})`);
      const report = await res.json();
      setMessage(
        report.ran
          ? `Pipeline complete: ${report.published ?? 0} published of ${report.cycle?.drafts?.length ?? 0} draft(s).`
          : `Skipped: ${report.reason}`,
      );
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const toggle = async (key: string, status: Schedule['status']) => {
    const action = status === 'active' ? 'pause' : 'resume';
    try {
      const res = await authFetch(`/automation/schedules/${key}/${action}`, { method: 'POST' });
      if (res.ok) await load();
      else setError(`Could not ${action} (${res.status}).`);
    } catch {
      setError('Could not reach the API.');
    }
  };

  const canManage = hasRole('super_admin', 'admin');

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Automation</h1>
        {canManage && (
          <button
            type="button"
            onClick={runPipeline}
            disabled={running}
            className="rounded bg-brand px-3 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {running ? 'Running…' : 'Run full pipeline now'}
          </button>
        )}
      </div>

      {message && (
        <p className="mt-3 rounded bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Schedules</h2>
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500 dark:bg-gray-900">
              <tr>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Cron</th>
                <th className="px-3 py-2 font-medium">Timezone</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {schedules.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-gray-400">
                    No schedules.
                  </td>
                </tr>
              )}
              {schedules.map((s) => (
                <tr key={s.key}>
                  <td className="px-3 py-2 font-medium">{s.name}</td>
                  <td className="px-3 py-2 font-mono text-xs text-gray-500">{s.cron}</td>
                  <td className="px-3 py-2 text-gray-500">{s.timezone}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded px-2 py-0.5 text-xs ${
                        s.status === 'active'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => toggle(s.key, s.status)}
                        className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
                      >
                        {s.status === 'active' ? 'Pause' : 'Resume'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Run history</h2>
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500 dark:bg-gray-900">
              <tr>
                <th className="px-3 py-2 font-medium">Started</th>
                <th className="px-3 py-2 font-medium">Finished</th>
                <th className="px-3 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {runs.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-3 py-6 text-center text-gray-400">
                    No runs yet.
                  </td>
                </tr>
              )}
              {runs.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 text-gray-500">
                    {r.startedAt ? new Date(r.startedAt).toLocaleString() : '—'}
                  </td>
                  <td className="px-3 py-2 text-gray-500">
                    {r.finishedAt ? new Date(r.finishedAt).toLocaleString() : '—'}
                  </td>
                  <td className="px-3 py-2">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AutomationPage() {
  return (
    <AdminChrome>
      <AutomationInner />
    </AdminChrome>
  );
}
