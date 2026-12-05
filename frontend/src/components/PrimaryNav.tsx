'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { primaryNav, moreNav } from '@/lib/categories';
import type { Locale } from '@/lib/i18n';

export function PrimaryNav({ locale, homeLabel, moreLabel }: { locale: Locale; homeLabel: string; moreLabel: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const base = `/${locale}`;
  const isActive = (href: string) => pathname === href;

  const linkCls = (active: boolean) =>
    `whitespace-nowrap px-3 py-2.5 text-sm font-semibold transition-colors ${
      active ? 'bg-crimson-dark text-white' : 'text-white/90 hover:bg-crimson-dark hover:text-white'
    }`;

  return (
    <nav className="bg-crimson text-white" aria-label="Primary">
      <div className="mx-auto flex max-w-6xl items-stretch px-2">
        <Link href={base} className={linkCls(isActive(base))}>
          {homeLabel}
        </Link>
        <div className="flex flex-1 items-stretch overflow-x-auto">
          {primaryNav.map((c) => {
            const href = `${base}/category/${c.slug}`;
            return (
              <Link key={c.slug} href={href} className={linkCls(isActive(href))}>
                {c.name}
              </Link>
            );
          })}
          {moreNav.length > 0 && (
            <div
              className="relative flex items-stretch"
              onMouseEnter={() => setOpen(true)}
              onMouseLeave={() => setOpen(false)}
            >
              <button
                type="button"
                className={linkCls(false)}
                aria-haspopup="true"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
              >
                {moreLabel} ▾
              </button>
              {open && (
                <div className="absolute left-0 top-full z-30 w-48 rounded-b border border-t-0 border-gray-200 bg-white py-1 shadow-lg">
                  {moreNav.map((c) => (
                    <Link
                      key={c.slug}
                      href={`${base}/category/${c.slug}`}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 hover:bg-gray-100 hover:text-crimson"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
