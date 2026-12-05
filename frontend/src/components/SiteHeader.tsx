import Link from 'next/link';
import { getDictionary, type Locale } from '@/lib/i18n';
import { istDateLine } from '@/lib/format';
import { LocaleSwitcher } from './LocaleSwitcher';
import { PrimaryNav } from './PrimaryNav';

function Globe() {
  return (
    <svg className="h-9 w-9 shrink-0" viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="22" fill="#c8102e" />
      <circle cx="24" cy="24" r="22" fill="none" stroke="#ffffff" strokeOpacity="0.35" />
      <ellipse cx="24" cy="24" rx="9" ry="22" fill="none" stroke="#fff" strokeWidth="1.5" strokeOpacity="0.8" />
      <path d="M3 18h42M3 30h42M2 24h44" stroke="#fff" strokeWidth="1.3" strokeOpacity="0.8" />
    </svg>
  );
}

function Social({ label, d }: { label: string; d: string }) {
  return (
    <a
      href="#"
      aria-label={label}
      className="text-slate-500 transition-colors hover:text-crimson"
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d={d} />
      </svg>
    </a>
  );
}

const SOCIALS = [
  { label: 'Facebook', d: 'M22 12a10 10 0 10-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0022 12z' },
  { label: 'X', d: 'M18.9 2H22l-7 8 8.2 12h-6.4l-5-7.3L6 22H3l7.5-8.6L2.5 2h6.6l4.5 6.6L18.9 2zm-1.1 18h1.8L8.3 4H6.4l11.4 16z' },
  { label: 'YouTube', d: 'M23 12s0-3.2-.4-4.7a2.5 2.5 0 00-1.8-1.8C19.3 5 12 5 12 5s-7.3 0-8.8.5A2.5 2.5 0 001.4 7.3C1 8.8 1 12 1 12s0 3.2.4 4.7a2.5 2.5 0 001.8 1.8C4.7 19 12 19 12 19s7.3 0 8.8-.5a2.5 2.5 0 001.8-1.8C23 15.2 23 12 23 12zm-13 3V9l5.2 3-5.2 3z' },
  { label: 'LinkedIn', d: 'M4.98 3.5A2.5 2.5 0 112.5 6 2.5 2.5 0 014.98 3.5zM3 8.98h4V21H3zM9 8.98h3.8v1.64h.05c.53-1 1.83-2.05 3.77-2.05 4 0 4.75 2.64 4.75 6.07V21h-4v-5.33c0-1.27-.02-2.9-1.77-2.9s-2.04 1.38-2.04 2.8V21H9z' },
  { label: 'Instagram', d: 'M12 2.2c3.2 0 3.6 0 4.9.07 1.2.06 1.8.26 2.2.43.6.2 1 .5 1.4 1 .5.4.8.8 1 1.4.2.4.4 1 .4 2.2.07 1.3.07 1.7.07 4.9s0 3.6-.07 4.9c-.06 1.2-.26 1.8-.43 2.2-.2.6-.5 1-1 1.4-.4.5-.8.8-1.4 1-.4.2-1 .4-2.2.4-1.3.07-1.7.07-4.9.07s-3.6 0-4.9-.07c-1.2-.06-1.8-.26-2.2-.43-.6-.2-1-.5-1.4-1-.5-.4-.8-.8-1-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.07-4.9c.06-1.2.26-1.8.43-2.2.2-.6.5-1 1-1.4.4-.5.8-.8 1.4-1 .4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2zm0 3.1A6.7 6.7 0 1018.7 12 6.7 6.7 0 0012 5.3zm0 11a4.3 4.3 0 114.3-4.3 4.3 4.3 0 01-4.3 4.3zm6.9-11.3a1.56 1.56 0 11-1.56-1.56 1.56 1.56 0 011.56 1.56z' },
];

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const base = `/${locale}`;
  return (
    <header>
      {/* Utility bar */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="tabular-nums">{istDateLine()}</span>
            <span className="hidden h-3 w-px bg-gray-300 sm:inline-block" />
            <span className="hidden items-center gap-3 sm:flex">
              <a href="#" className="hover:text-crimson">{t.utility.about}</a>
              <a href="#" className="hover:text-crimson">{t.utility.contact}</a>
              <a href="#" className="hover:text-crimson">{t.utility.advertise}</a>
              <Link href={`${base}/sitemap.xml`} className="hover:text-crimson">{t.utility.sitemap}</Link>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5">
              {SOCIALS.map((s) => (
                <Social key={s.label} label={s.label} d={s.d} />
              ))}
            </div>
            <span className="h-3 w-px bg-gray-300" />
            <LocaleSwitcher current={locale} />
          </div>
        </div>
      </div>

      {/* Brand row */}
      <div className="bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-4 md:flex-row">
          <Link href={base} className="flex items-center gap-3">
            <Globe />
            <span className="leading-tight">
              <span className="block text-2xl font-extrabold tracking-tight text-slate-900">
                India <span className="text-crimson">Articles</span>
              </span>
              <span className="block text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
                {t.tagline}
              </span>
            </span>
          </Link>

          {/* Self-promo banner (ad slot) */}
          <div className="relative hidden h-20 w-full max-w-md overflow-hidden rounded-md bg-gradient-to-r from-ink via-slate-800 to-crimson-dark px-5 py-3 text-white md:flex md:items-center md:justify-between">
            <div>
              <p className="text-base font-bold leading-tight">Stay Informed. Stay Ahead.</p>
              <p className="text-xs text-white/80">India&apos;s Premium News &amp; Analysis Platform</p>
            </div>
            <Link
              href={base}
              className="rounded bg-crimson px-3 py-1.5 text-xs font-semibold hover:bg-crimson-light"
            >
              Explore More
            </Link>
            <span className="absolute right-2 top-1 text-[9px] uppercase tracking-wide text-white/40">Promo</span>
          </div>
        </div>
      </div>

      <PrimaryNav locale={locale} homeLabel={t.nav.home} moreLabel={t.nav.more} />
    </header>
  );
}
