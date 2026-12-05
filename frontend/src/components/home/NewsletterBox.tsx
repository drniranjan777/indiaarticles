'use client';

import { useState } from 'react';

export function NewsletterBox({
  labels,
}: {
  labels: { title: string; sub: string; placeholder: string; cta: string; trust: string };
}) {
  const [done, setDone] = useState(false);
  const [email, setEmail] = useState('');

  return (
    <div className="rounded-lg bg-gradient-to-br from-ink via-slate-800 to-slate-900 p-6 text-white">
      <div className="flex items-start gap-3">
        <svg className="mt-0.5 h-8 w-8 shrink-0 text-crimson-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
        <div>
          <h3 className="text-lg font-bold leading-tight">{labels.title}</h3>
          <p className="mt-1 text-sm text-white/70">{labels.sub}</p>
        </div>
      </div>

      {done ? (
        <p className="mt-4 rounded bg-white/10 px-3 py-2 text-sm text-green-300">
          ✓ Thanks — you&apos;re on the list.
        </p>
      ) : (
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (email.trim()) setDone(true);
          }}
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={labels.placeholder}
            aria-label="Email address"
            className="w-full rounded border border-white/20 bg-white/95 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-crimson"
          />
          <button
            type="submit"
            className="shrink-0 rounded bg-crimson px-4 py-2 text-sm font-semibold hover:bg-crimson-light"
          >
            {labels.cta}
          </button>
        </form>
      )}
      <p className="mt-2 text-xs text-white/50">{labels.trust}</p>
    </div>
  );
}
