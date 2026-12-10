import React from "react";

export interface DonutSlice {
  label: string;
  count: number;
  pct: number;
  color: string;
}

export function RecruitmentDonut({
  slices,
  centerValue,
  centerLabel,
  size = 136,
}: {
  slices: readonly DonutSlice[];
  centerValue: string;
  centerLabel: string;
  size?: number;
}) {
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-muted/40"
        />
        {slices.map((s) => {
          const dash = (Math.max(0, s.pct) / 100) * c;
          const el = (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          );
          offset += dash;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-bold leading-tight text-foreground">{centerValue}</span>
        <span className="text-[11px] font-medium text-muted-foreground">{centerLabel}</span>
      </div>
    </div>
  );
}

export function TimeToHireAreaChart({
  data,
}: {
  data: { month: string; days: number }[];
}) {
  const w = 360;
  const h = 150;
  const padX = 28;
  const padY = 18;
  const minVal = 20;
  const maxVal = 40;
  const span = maxVal - minVal;

  const points = data.map((d, idx) => {
    const x = padX + (idx * (w - padX * 2)) / Math.max(1, data.length - 1);
    const y = padY + ((maxVal - d.days) / span) * (h - padY * 2);
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(h - padY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(h - padY).toFixed(1)} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h + 22}`} className="w-full overflow-visible">
      <defs>
        <linearGradient id="tthGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ea580c" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ea580c" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[20, 25, 30, 35, 40].map((tick) => {
        const y = padY + ((maxVal - tick) / span) * (h - padY * 2);
        return (
          <g key={tick}>
            <line x1={padX} x2={w - padX} y1={y} y2={y} stroke="currentColor" className="text-border" strokeDasharray="3 3" />
            <text x={4} y={y + 4} className="fill-muted-foreground text-[10px]">
              {tick}
            </text>
          </g>
        );
      })}
      <path d={areaPath} fill="url(#tthGrad)" />
      <path d={linePath} fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p) => (
        <g key={p.month}>
          <circle cx={p.x} cy={p.y} r="4.5" fill="#fff" stroke="#ea580c" strokeWidth="2.5" />
          <text x={p.x} y={h + 14} textAnchor="middle" className="fill-muted-foreground text-[10px] font-medium">
            {p.month}
          </text>
        </g>
      ))}
    </svg>
  );
}
