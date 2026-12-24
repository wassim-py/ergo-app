'use client';

import React from 'react';
import type { HistogramBin, RegressionResult, VariableStats } from '@/lib/statistics/descriptive';

export function HistogramChart({
  bins,
  stats,
  unit = 'cm',
  labelP5 = 'P5',
  labelP50 = 'P50',
  labelP95 = 'P95',
}: {
  bins: HistogramBin[];
  stats: VariableStats;
  unit?: string;
  labelP5?: string;
  labelP50?: string;
  labelP95?: string;
}) {
  if (bins.length === 0) {
    return <div className="h-60 flex items-center justify-center text-sm text-ink-muted">—</div>;
  }

  const w = 540;
  const h = 230;
  const padL = 38;
  const padR = 18;
  const padT = 24;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxY = Math.max(
    1,
    ...bins.map((b) => Math.max(b.count, b.normalDensityCount))
  );
  const minX = bins[0].x0;
  const maxX = bins[bins.length - 1].x1;
  const spanX = maxX - minX || 1;

  const xScale = (val: number) => padL + ((val - minX) / spanX) * plotW;
  const yScale = (cnt: number) => padT + plotH - (cnt / maxY) * plotH;

  const curvePts = bins
    .map((b, i) => `${i === 0 ? 'M' : 'L'} ${xScale(b.mid).toFixed(1)} ${yScale(b.normalDensityCount).toFixed(1)}`)
    .join(' ');

  const markers = [
    { val: stats.percentiles.p5, label: labelP5, color: '#C93B14' },
    { val: stats.percentiles.p50, label: labelP50, color: '#0E7C5F' },
    { val: stats.percentiles.p95, label: labelP95, color: '#1B3BF5' },
  ];

  return (
    <div dir="ltr" className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto overflow-visible">
      {/* Baseline axes */}
      <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="currentColor" strokeOpacity="0.22" />
      <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="currentColor" strokeOpacity="0.22" />

      {/* Bars */}
      {bins.map((b, idx) => {
        const bx = xScale(b.x0) + 2;
        const bw = Math.max(4, xScale(b.x1) - xScale(b.x0) - 4);
        const by = yScale(b.count);
        const bh = padT + plotH - by;
        return (
          <g key={idx}>
            <rect
              x={bx}
              y={by}
              width={bw}
              height={bh}
              rx={3}
              fill="#1B3BF5"
              fillOpacity={0.18}
              stroke="#1B3BF5"
              strokeOpacity={0.65}
            />
            <text
              x={bx + bw / 2}
              y={padT + plotH + 14}
              textAnchor="middle"
              className="fill-ink-muted font-mono text-[11px]"
            >
              {b.mid.toFixed(0)}
            </text>
          </g>
        );
      })}

      {/* Gaussian Curve */}
      <path d={curvePts} fill="none" stroke="#0E7C5F" strokeWidth={2} />

      {/* P5, P50, P95 Vertical Reference Lines */}
      {markers.map((m) => {
        const mx = xScale(m.val);
        return (
          <g key={m.label}>
            <line
              x1={mx}
              y1={padT - 6}
              x2={mx}
              y2={padT + plotH}
              stroke={m.color}
              strokeWidth={1.4}
              strokeDasharray="3 3"
            />
            <text
              x={mx}
              y={padT - 10}
              textAnchor="middle"
              fill={m.color}
              className="font-mono text-[11px] font-semibold"
            >
              {m.label}:{m.val}
            </text>
          </g>
        );
      })}

      <text x={padL + plotW / 2} y={h - 3} textAnchor="middle" className="fill-ink-secondary font-mono text-[12px]">
        {unit} (N={stats.n})
      </text>
      </svg>
    </div>
  );
}

export function BoxplotComparison({
  overall,
  male,
  female,
  labels,
}: {
  overall: VariableStats;
  male: VariableStats;
  female: VariableStats;
  labels: { all: string; male: string; female: string };
}) {
  const rows = [
    { label: labels.all, s: overall, color: '#0E7C5F' },
    { label: labels.male, s: male, color: '#1B3BF5' },
    { label: labels.female, s: female, color: '#C93B14' },
  ].filter((r) => r.s.n > 0);

  if (rows.length === 0) return null;

  const minVal = Math.min(...rows.map((r) => r.s.min));
  const maxVal = Math.max(...rows.map((r) => r.s.max));
  const span = maxVal - minVal || 1;
  const w = 520;
  const h = 180;
  const padL = 78;
  const padR = 24;
  const plotW = w - padL - padR;

  const x = (v: number) => padL + ((v - minVal) / span) * plotW;

  return (
    <div dir="ltr" className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
      {rows.map((r, idx) => {
        const cy = 36 + idx * 46;
        const p5 = x(r.s.percentiles.p5);
        const p25 = x(r.s.percentiles.p25);
        const p50 = x(r.s.percentiles.p50);
        const p75 = x(r.s.percentiles.p75);
        const p95 = x(r.s.percentiles.p95);

        return (
          <g key={r.label}>
            <text x={8} y={cy + 4} className="fill-ink-primary text-[11px] font-medium">
              {r.label} ({r.s.n})
            </text>
            {/* P5 to P95 whisker */}
            <line x1={p5} y1={cy} x2={p95} y2={cy} stroke={r.color} strokeWidth={1.6} />
            <line x1={p5} y1={cy - 6} x2={p5} y2={cy + 6} stroke={r.color} strokeWidth={1.6} />
            <line x1={p95} y1={cy - 6} x2={p95} y2={cy + 6} stroke={r.color} strokeWidth={1.6} />
            {/* IQR Box P25-P75 */}
            <rect
              x={p25}
              y={cy - 11}
              width={Math.max(4, p75 - p25)}
              height={22}
              rx={3}
              fill={r.color}
              fillOpacity={0.2}
              stroke={r.color}
              strokeWidth={1.5}
            />
            {/* Median P50 */}
            <line x1={p50} y1={cy - 11} x2={p50} y2={cy + 11} stroke={r.color} strokeWidth={2.5} />
            <text x={p50} y={cy - 15} textAnchor="middle" className="fill-ink-secondary font-mono text-[11px]">
              {r.s.percentiles.p50}
            </text>
          </g>
        );
      })}
      <text x={padL} y={h - 8} className="fill-ink-muted font-mono text-[12px]">
        Min {minVal}
      </text>
      <text x={padL + plotW} y={h - 8} textAnchor="end" className="fill-ink-muted font-mono text-[12px]">
        Max {maxVal}
      </text>
      </svg>
    </div>
  );
}

export function ScatterRegressionPlot({
  regression,
  xLabel,
  yLabel,
}: {
  regression: RegressionResult;
  xLabel: string;
  yLabel: string;
}) {
  if (regression.points.length < 2) {
    return <div className="h-60 flex items-center justify-center text-sm text-ink-muted">—</div>;
  }

  const w = 520;
  const h = 230;
  const padL = 44;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const xs = regression.points.map((p) => p.x);
  const ys = regression.points.map((p) => p.y);
  const minX = Math.min(...xs) - 2;
  const maxX = Math.max(...xs) + 2;
  const minY = Math.min(...ys) - 2;
  const maxY = Math.max(...ys) + 2;

  const sx = (v: number) => padL + ((v - minX) / (maxX - minX || 1)) * plotW;
  const sy = (v: number) => padT + plotH - ((v - minY) / (maxY - minY || 1)) * plotH;

  const lineY1 = regression.slope * minX + regression.intercept;
  const lineY2 = regression.slope * maxX + regression.intercept;

  return (
    <div dir="ltr" className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
      <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="currentColor" strokeOpacity="0.22" />
      <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="currentColor" strokeOpacity="0.22" />

      {/* Points */}
      {regression.points.map((pt, i) => (
        <circle
          key={i}
          cx={sx(pt.x)}
          cy={sy(pt.y)}
          r={4}
          fill={pt.sex === 'F' ? '#C93B14' : '#1B3BF5'}
          fillOpacity={0.78}
        />
      ))}

      {/* Regression Line */}
      <line
        x1={sx(minX)}
        y1={sy(lineY1)}
        x2={sx(maxX)}
        y2={sy(lineY2)}
        stroke="#0E7C5F"
        strokeWidth={2}
      />

      <text x={padL + 8} y={padT + 14} className="fill-ergo font-mono text-[11px] font-semibold">
        y = {regression.slope}x + {regression.intercept} · R² = {regression.r2}
      </text>
      <text x={padL + plotW / 2} y={h - 6} textAnchor="middle" className="fill-ink-muted font-mono text-[12px]">
        {xLabel}
      </text>
      <text x={14} y={padT + plotH / 2} transform={`rotate(-90 14 ${padT + plotH / 2})`} textAnchor="middle" className="fill-ink-muted font-mono text-[12px]">
        {yLabel}
      </text>
      </svg>
    </div>
  );
}
