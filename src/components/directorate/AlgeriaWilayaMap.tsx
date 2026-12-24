'use client';

import React from 'react';
import type { WilayaInfo } from '@/lib/data/wilayas';

export interface WilayaLiveRecord extends WilayaInfo {
  hasLiveSurvey: boolean;
  liveCohortsCount: number;
  liveStudentsCount: number;
  meanStatureCm: number;
  complianceRate: number;
  alertsCount: number;
}

interface Props {
  wilayas: WilayaLiveRecord[];
  selectedCode: string;
  onSelect: (w: WilayaLiveRecord) => void;
  locale: 'en' | 'ar';
}

export function AlgeriaWilayaMap({ wilayas, selectedCode, onSelect, locale }: Props) {
  const complianceColor = (rate: number) => {
    if (rate >= 70) return '#0E7C5F';
    if (rate >= 55) return '#1B3BF5';
    if (rate >= 48) return '#C93B14';
    return '#B91C1C';
  };

  return (
    <div className="w-full" dir="ltr">
      <svg viewBox="0 0 580 510" className="w-full h-auto max-h-[430px] select-none">
        {/* Stylized geographic boundary silhouette of Algeria */}
        <path
          d="M 110,72 L 185,56 L 245,42 L 315,32 L 395,30 L 468,38 L 478,105 L 442,168 L 456,245 L 512,355 L 495,435 L 415,445 L 348,496 L 242,456 L 175,380 L 42,315 L 48,240 L 108,195 L 116,130 Z"
          fill="var(--bg-subtle)"
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />

        {/* Latitude / Longitude Architectural Reference Grid */}
        {[120, 220, 320, 420].map((y) => (
          <line key={y} x1={30} y1={y} x2={540} y2={y} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {[120, 220, 320, 420].map((x) => (
          <line key={x} x1={x} y1={20} x2={x} y2={495} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* 58 Wilaya Nodes */}
        {wilayas.map((w) => {
          const isSelected = w.code === selectedCode;
          const fill = complianceColor(w.complianceRate);
          const r = w.hasLiveSurvey ? 9.5 : 5.8;

          return (
            <g
              key={w.code}
              onClick={() => onSelect(w)}
              className="cursor-pointer transition-transform"
            >
              {isSelected && (
                <circle
                  cx={w.cx}
                  cy={w.cy}
                  r={r + 5}
                  fill="none"
                  stroke={fill}
                  strokeWidth={2}
                />
              )}
              <circle
                cx={w.cx}
                cy={w.cy}
                r={r}
                fill={fill}
                fillOpacity={w.hasLiveSurvey ? 0.95 : 0.72}
                stroke="#FFFFFF"
                strokeWidth={w.hasLiveSurvey ? 2 : 1}
              />
              {(w.hasLiveSurvey || isSelected) && (() => {
                const lx =
                  w.code === '25' ? w.cx + r + 5 : w.code === '16' ? w.cx - 8 : w.cx;
                const ly =
                  w.code === '19'
                    ? w.cy + r + 11
                    : w.code === '25'
                    ? w.cy + 3
                    : w.cy - r - 4;
                const anchor = w.code === '25' ? 'start' : 'middle';
                return (
                  <text
                    x={lx}
                    y={ly}
                    textAnchor={anchor}
                    className="fill-ink-primary font-mono text-[9.5px] font-semibold"
                  >
                    {w.code} {locale === 'ar' ? w.nameAr : w.nameEn}
                  </text>
                );
              })()}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 pt-3 text-xs text-ink-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0E7C5F]" /> ≥70%
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#1B3BF5]" /> 55–69%
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#C93B14]" /> 48–54%
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#B91C1C]" /> &lt;48%
        </span>
      </div>
    </div>
  );
}
