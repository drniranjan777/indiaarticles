'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { EmptyState, Notice, PageHeader, Panel, Td, Th } from '@/components/admin/ui';
import { LineChart } from '@/components/admin/charts';
import { useAuth } from '@/lib/auth';

interface AiUsage {
  totals: { runs: number; costUsd: number; tokensInput: number; tokensOutput: number };
  byAgent: Array<{ key: string; name: string; runs: number; costUsd: number; tokensInput: number; tokensOutput: number }>;
  byModel: Array<{ model: string; runs: number; costUsd: number; tokensInput: number; tokensOutput: number }>;
  daily: Array<{ date: string; costUsd: number; tokens: number; runs: number }>;
  windowDays: number;
}

const usd = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (n: number) => n.toLocaleString();

function ApiUsageInner() {
  const { authFetch } = useAuth();
  const [data, setData] = useState<AiUsage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch('/analytics/ai-usage');
      if (res.status === 403) return setError('You do not have access to usage data.');
      if (res.ok) setData(await res.json());
      else setError(`Could not load usage (${res.status}).`);
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasRuns = (data?.totals.runs ?? 0) > 0;

  return (
    <div>
      <PageHeader title="API Usage" subtitle="AI token spend and cost — summed from real run records" />
      {error && <Notice kind="error">{error}</Notice>}
      <Notice kind="info">
        These figures are summed from stored AI run metadata. No AI runs have been recorded yet if everything reads
        zero — they populate once the newsroom pipeline runs with an AI key configured.
      </Notice>

      <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total AI runs" value={num(data?.totals.runs ?? 0)} />
        <Stat label="Total cost" value={usd(data?.totals.costUsd ?? 0)} />
        <Stat label="Input tokens" value={num(data?.totals.tokensInput ?? 0)} />
        <Stat label="Output tokens" value={num(data?.totals.tokensOutput ?? 0)} />
      </div>

      <Panel title={`Daily cost (last ${data?.windowDays ?? 14} days)`} className="mb-5">
        {data && hasRuns ? (
          <LineChart
            labels={data.daily.map((d) => d.date.slice(5))}
            series={[{ label: 'Cost (USD)', color: '#c8102e', data: data.daily.map((d) => Math.round(d.costUsd * 100)) }]}
          />
        ) : (
          <EmptyState icon="api" message="No AI cost recorded in this window yet." />
        )}
        {data && hasRuns && <p className="mt-1 text-[11px] text-slate-400">Values in US cents.</p>}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="By agent" pad={false}>
          <UsageTable
            rows={(data?.byAgent ?? []).map((a) => ({ label: a.name, runs: a.runs, cost: a.costUsd, tin: a.tokensInput, tout: a.tokensOutput }))}
            head="Agent"
          />
        </Panel>
        <Panel title="By model" pad={false}>
          <UsageTable
            rows={(data?.byModel ?? []).map((m) => ({ label: m.model, runs: m.runs, cost: m.costUsd, tin: m.tokensInput, tout: m.tokensOutput }))}
            head="Model"
          />
        </Panel>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function UsageTable({
  rows,
  head,
}: {
  rows: Array<{ label: string; runs: number; cost: number; tin: number; tout: number }>;
  head: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-gray-100 bg-gray-50">
          <tr>
            <Th>{head}</Th>
            <Th className="text-right">Runs</Th>
            <Th className="text-right">Cost</Th>
            <Th className="text-right">In</Th>
            <Th className="text-right">Out</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.length === 0 && (
            <tr>
              <td colSpan={5}>
                <EmptyState message="No usage recorded." />
              </td>
            </tr>
          )}
          {rows.map((r) => (
            <tr key={r.label} className="hover:bg-gray-50">
              <Td className="font-semibold text-slate-800">{r.label}</Td>
              <Td className="text-right tabular-nums">{num(r.runs)}</Td>
              <Td className="text-right tabular-nums">{usd(r.cost)}</Td>
              <Td className="text-right tabular-nums text-slate-500">{num(r.tin)}</Td>
              <Td className="text-right tabular-nums text-slate-500">{num(r.tout)}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ApiUsagePage() {
  return (
    <AdminChrome>
      <ApiUsageInner />
    </AdminChrome>
  );
}
