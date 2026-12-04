'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { useAuth } from '@/lib/auth';

interface AgentPrompt {
  version: number;
  template: string;
  isActive: boolean;
}
interface Agent {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isEnabled: boolean;
  prompts: AgentPrompt[];
}

function AiConfigInner() {
  const { authFetch } = useAuth();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch('/ai/agents');
      if (res.ok) {
        setAgents(await res.json());
      } else if (res.status === 403) {
        setError('Your role cannot view AI configuration (admins only).');
      } else {
        setError(`Could not load agents (${res.status}).`);
      }
    } catch {
      setError('Could not reach the API. Is the backend running?');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <h1 className="text-2xl font-bold">AI Configuration</h1>
      <p className="mt-1 text-sm text-gray-500">
        Agents and their active prompt. Editing prompts/models is wired in a later phase.
      </p>

      {error && (
        <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-3">
        {agents.map((agent) => {
          const active = agent.prompts.find((p) => p.isActive) ?? agent.prompts[0];
          return (
            <div key={agent.id} className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">{agent.name}</h2>
                  <code className="text-xs text-gray-400">{agent.key}</code>
                </div>
                <span
                  className={`rounded px-2 py-0.5 text-xs ${
                    agent.isEnabled
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      : 'bg-gray-100 text-gray-500 dark:bg-gray-800'
                  }`}
                >
                  {agent.isEnabled ? 'enabled' : 'disabled'}
                </span>
              </div>
              {agent.description && (
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{agent.description}</p>
              )}
              {active && (
                <div className="mt-3 rounded bg-gray-50 p-3 text-xs text-gray-600 dark:bg-gray-900 dark:text-gray-400">
                  <span className="font-medium">Prompt v{active.version}:</span> {active.template}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AiConfigPage() {
  return (
    <AdminChrome>
      <AiConfigInner />
    </AdminChrome>
  );
}
