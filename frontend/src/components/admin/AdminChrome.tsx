'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { AdminIcon } from './AdminIcon';

interface NavItem {
  icon: string;
  label: string;
  href: string; // relative to /{locale}/admin, or a /soon?m= stub
}

const NAV: NavItem[] = [
  { icon: 'dashboard', label: 'Dashboard', href: '' },
  { icon: 'newsroom', label: 'AI Newsroom', href: '/newsroom' },
  { icon: 'article', label: 'Article Management', href: '/soon?m=Article%20Management' },
  { icon: 'category', label: 'Category Management', href: '/soon?m=Category%20Management' },
  { icon: 'translate', label: 'Translation Manager', href: '/soon?m=Translation%20Manager' },
  { icon: 'sources', label: 'News Sources', href: '/soon?m=News%20Sources' },
  { icon: 'stock', label: 'Stock Market', href: '/financial' },
  { icon: 'technical', label: 'Technical Analysis', href: '/soon?m=Technical%20Analysis' },
  { icon: 'seo', label: 'SEO Manager', href: '/soon?m=SEO%20Manager' },
  { icon: 'media', label: 'Media Library', href: '/soon?m=Media%20Library' },
  { icon: 'scheduler', label: 'Scheduler', href: '/automation' },
  { icon: 'analytics', label: 'Analytics', href: '/analytics' },
  { icon: 'api', label: 'API Usage', href: '/soon?m=API%20Usage' },
  { icon: 'logs', label: 'System Logs', href: '/soon?m=System%20Logs' },
  { icon: 'users', label: 'User Management', href: '/soon?m=User%20Management' },
  { icon: 'settings', label: 'Settings', href: '/soon?m=Settings' },
];

export function AdminChrome({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const rawLocale = String(params.locale ?? 'en');
  const locale: Locale = isLocale(rawLocale) ? rawLocale : 'en';
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false); // mobile sidebar

  useEffect(() => {
    if (!loading && !user) router.replace(`/${locale}/admin/login`);
  }, [loading, user, locale, router]);

  if (loading) return <div className="p-6 text-sm text-slate-500">Loading…</div>;
  if (!user) return null;

  const base = `/${locale}/admin`;
  const role = user.roles[0]?.replace('_', ' ') ?? 'user';

  const isActive = (href: string) => {
    const full = `${base}${href.split('?')[0]}`;
    if (href === '') return pathname === base || pathname === `${base}/`;
    return pathname === full || pathname.startsWith(`${full}/`);
  };

  const Sidebar = (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-gray-200 bg-white">
      <Link href={`/${locale}`} className="flex items-center gap-2 border-b border-gray-100 px-4 py-4">
        <svg className="h-8 w-8" viewBox="0 0 48 48" aria-hidden>
          <circle cx="24" cy="24" r="22" fill="#c8102e" />
          <ellipse cx="24" cy="24" rx="9" ry="22" fill="none" stroke="#fff" strokeWidth="1.5" strokeOpacity="0.8" />
          <path d="M3 18h42M3 30h42M2 24h44" stroke="#fff" strokeWidth="1.2" strokeOpacity="0.8" />
        </svg>
        <span className="leading-tight">
          <span className="block text-base font-extrabold text-slate-900">
            India <span className="text-crimson">Articles</span>
          </span>
          <span className="block text-[9px] uppercase tracking-widest text-slate-400">Trusted News. In-Depth Analysis.</span>
        </span>
      </Link>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3 text-sm">
        {NAV.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.label}
              href={`${base}${item.href}`}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-md px-3 py-2 font-medium transition-colors ${
                active ? 'bg-crimson text-white' : 'text-slate-600 hover:bg-gray-100 hover:text-slate-900'
              }`}
            >
              <AdminIcon name={item.icon} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-100 p-3">
        <Link href={`${base}/automation`} className="block rounded-lg bg-slate-50 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <AdminIcon name="calendar" className="h-4 w-4 text-crimson" /> Automation
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Daily cycle — manage in Scheduler</p>
        </Link>
        <Link
          href={`${base}/automation`}
          className="mt-2 block rounded-md border border-gray-200 py-1.5 text-center text-xs font-semibold text-slate-600 hover:bg-gray-50"
        >
          Manage Automation
        </Link>
      </div>
    </aside>
  );

  return (
    <div className="news-surface flex min-h-screen">
      {/* Desktop sidebar */}
      <div className="hidden lg:block">{Sidebar}</div>

      {/* Mobile sidebar overlay */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full">{Sidebar}</div>
        </div>
      )}

      <div className="flex min-h-screen flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-2.5">
          <button type="button" onClick={() => setOpen(true)} className="text-slate-500 lg:hidden" aria-label="Open menu">
            <AdminIcon name="menu" />
          </button>
          <div className="relative hidden flex-1 sm:block">
            <AdminIcon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search articles, categories…"
              aria-label="Search"
              className="w-full max-w-md rounded-md border border-gray-200 bg-gray-50 py-1.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-crimson/30"
            />
          </div>
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden items-center gap-1.5 text-xs font-medium text-slate-600 sm:flex">
              <span className="h-2 w-2 rounded-full bg-green-500" /> System Online
            </span>
            <div className="relative text-slate-500">
              <AdminIcon name="bell" />
              <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-crimson text-[9px] font-bold text-white">
                3
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-crimson text-sm font-bold text-white">
                {(user.displayName || 'A').charAt(0).toUpperCase()}
              </span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-sm font-semibold text-slate-800">{user.displayName}</span>
                <span className="block text-[11px] capitalize text-slate-400">{role}</span>
              </span>
              <button
                type="button"
                onClick={() => void logout().then(() => router.replace(`/${locale}/admin/login`))}
                className="ml-1 text-slate-400 hover:text-crimson"
                aria-label="Sign out"
                title="Sign out"
              >
                <AdminIcon name="logout" className="h-5 w-5" />
              </button>
            </div>
          </div>
        </header>

        <main id="main" className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
