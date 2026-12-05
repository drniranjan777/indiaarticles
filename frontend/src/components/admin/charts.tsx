/* Dependency-free SVG chart primitives for the admin dashboard. Pure components. */

export function LineChart({
  labels,
  series,
  height = 220,
}: {
  labels: string[];
  series: Array<{ label: string; color: string; data: number[] }>;
  height?: number;
}) {
  const W = 640;
  const H = height;
  const padL = 44;
  const padR = 12;
  const padT = 12;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const n = labels.length;
  const max = Math.max(1, ...series.flatMap((s) => s.data));
  const niceMax = Math.ceil(max / 50000) * 50000 || max;
  const x = (i: number) => padL + (n <= 1 ? 0 : (i * innerW) / (n - 1));
  const y = (v: number) => padT + innerH - (v / niceMax) * innerH;
  const fmt = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}K` : `${v}`);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Traffic chart">
      {[0, 0.25, 0.5, 0.75, 1].map((f) => {
        const gy = padT + innerH - f * innerH;
        return (
          <g key={f}>
            <line x1={padL} y1={gy} x2={W - padR} y2={gy} stroke="#e5e7eb" strokeWidth="1" />
            <text x={padL - 6} y={gy + 3} textAnchor="end" className="fill-slate-400 text-[9px]">
              {fmt(niceMax * f)}
            </text>
          </g>
        );
      })}
      {series.map((s) => {
        const pts = s.data.map((v, i) => `${x(i)},${y(v)}`).join(' ');
        const area = `${padL},${padT + innerH} ${pts} ${x(n - 1)},${padT + innerH}`;
        return (
          <g key={s.label}>
            <polygon points={area} fill={s.color} opacity="0.08" />
            <polyline points={pts} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" />
            {s.data.map((v, i) => (
              <circle key={i} cx={x(i)} cy={y(v)} r="2.5" fill={s.color} />
            ))}
          </g>
        );
      })}
      {labels.map((l, i) => (
        <text key={l + i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-slate-400 text-[9px]">
          {l}
        </text>
      ))}
    </svg>
  );
}

export function Donut({
  segments,
  centerValue,
  centerLabel,
  size = 170,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  centerValue: string;
  centerLabel: string;
  size?: number;
}) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: size, height: size }} role="img" aria-label="Category performance">
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        {segments.map((s) => {
          const frac = s.value / total;
          const dash = frac * c;
          const circle = (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="16"
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-offset}
            />
          );
          offset += dash;
          return circle;
        })}
      </g>
      <text x="50%" y="46%" textAnchor="middle" className="fill-slate-900 text-[18px] font-bold">
        {centerValue}
      </text>
      <text x="50%" y="60%" textAnchor="middle" className="fill-slate-400 text-[9px]">
        {centerLabel}
      </text>
    </svg>
  );
}

export function Gauge({
  value,
  label,
  color = '#16a34a',
  size = 92,
}: {
  value: number; // 0..100
  label: string;
  color?: string;
  size?: number;
}) {
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const dash = (pct / 100) * c;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox={`0 0 ${size} ${size}`} style={{ width: size, height: size }} role="img" aria-label={`${label} ${pct}%`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth="7" />
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${c - dash}`}
          />
        </g>
        <text x="50%" y="54%" textAnchor="middle" className="fill-slate-900 text-[16px] font-bold">
          {pct}%
        </text>
      </svg>
      <span className="mt-1 text-xs font-medium text-slate-500">{label}</span>
    </div>
  );
}

export function Sparkline({ color = '#16a34a', className = 'h-12 w-full' }: { color?: string; className?: string }) {
  return (
    <svg viewBox="0 0 300 60" className={className} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`spk-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0,48 L30,42 L60,45 L90,32 L120,36 L150,22 L180,26 L210,16 L240,20 L270,10 L300,6" fill="none" stroke={color} strokeWidth="2" />
      <path d="M0,48 L30,42 L60,45 L90,32 L120,36 L150,22 L180,26 L210,16 L240,20 L270,10 L300,6 L300,60 L0,60 Z" fill={`url(#spk-${color.replace('#', '')})`} />
    </svg>
  );
}
