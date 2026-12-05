/* Minimal stroke-icon set for the admin sidebar/topbar. */
const PATHS: Record<string, string> = {
  dashboard: 'M3 3h7v7H3zM14 3h7v4h-7zM14 10h7v11h-7zM3 14h7v7H3z',
  newsroom: 'M12 3l2 4 4 .5-3 3 .8 4.5L12 13l-3.8 2 .8-4.5-3-3 4-.5z',
  article: 'M6 3h9l3 3v15H6zM14 3v4h4M9 12h6M9 16h6',
  category: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  translate: 'M4 5h7M8 3v2c0 4-2 7-5 8M5 9c0 3 3 5 6 6M13 20l4-9 4 9M14.5 17h5',
  sources: 'M4 11a9 9 0 019 9M4 4a16 16 0 0116 16M6 19a1 1 0 100-2 1 1 0 000 2z',
  stock: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  technical: 'M3 17l5-5 4 4 8-9M21 7h-4M21 7v4',
  seo: 'M11 4a7 7 0 105 12l5 5M11 4a7 7 0 010 14',
  media: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M9 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
  scheduler: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M9 15h2M14 15h1',
  analytics: 'M4 20V4M20 20H4M8 16v-5M12 16V8M16 16v-8',
  api: 'M4 12h4l2 6 4-16 2 10h4',
  logs: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  users: 'M16 21v-2a4 4 0 00-8 0v2M12 11a4 4 0 100-8 4 4 0 000 8M22 21v-2a4 4 0 00-3-3.8',
  settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 11-4 0v-.1a1.6 1.6 0 00-2.7-1.1l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00-1.1-2.7H3a2 2 0 110-4h.1A1.6 1.6 0 004.2 8.4l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 001.8.3H9a1.6 1.6 0 001-1.5V3a2 2 0 114 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V9a1.6 1.6 0 001.5 1H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  bell: 'M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
  logout: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
  menu: 'M3 6h18M3 12h18M3 18h18',
  bolt: 'M13 2L3 14h7l-1 8 11-13h-8z',
};

export function AdminIcon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name] ?? PATHS.dashboard} />
    </svg>
  );
}
