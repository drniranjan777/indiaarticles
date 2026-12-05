'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { AdminIcon } from '@/components/admin/AdminIcon';

function SoonInner() {
  const params = useParams();
  const search = useSearchParams();
  const locale = String(params.locale ?? 'en');
  const moduleName = search.get('m') ?? 'This module';

  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-crimson/10 text-crimson">
        <AdminIcon name="bolt" className="h-8 w-8" />
      </span>
      <h1 className="mt-6 text-2xl font-bold text-slate-900">{moduleName}</h1>
      <p className="mt-2 text-sm text-slate-500">
        This part of the console is on the roadmap and not yet wired up. The backend data model and APIs it
        will build on are already in place.
      </p>
      <Link
        href={`/${locale}/admin`}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-crimson px-4 py-2 text-sm font-semibold text-white hover:bg-crimson-light"
      >
        <AdminIcon name="dashboard" className="h-4 w-4" /> Back to Dashboard
      </Link>
    </div>
  );
}

export default function AdminSoonPage() {
  return (
    <AdminChrome>
      <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading…</div>}>
        <SoonInner />
      </Suspense>
    </AdminChrome>
  );
}
