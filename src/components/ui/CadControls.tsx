'use client';

import React from 'react';
import { Check } from 'lucide-react';
import type { FurnitureType } from '@/lib/ergonomics/equations';
import type { TimberFinish } from '@/components/studio3d/ParametricChairMesh';

/**
 * Animated circular radial gauge for accommodation & compliance telemetry.
 */
export function RadialGauge({
  value,
  label,
  size = 84,
  color = 'var(--accent-ergo)',
}: {
  value: number;
  label?: string;
  size?: number;
  color?: string;
}) {
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-subtle)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono font-bold text-base tabular-nums text-ink-primary leading-none">
          {Math.round(clamped)}%
        </span>
        {label && <span className="text-xs text-ink-muted mt-0.5 leading-none">{label}</span>}
      </div>
    </div>
  );
}

/**
 * Custom technical silhouette icons for the 5 school furniture configurations.
 */
export function FurnitureSilhouetteIcon({ type, active }: { type: FurnitureType; active?: boolean }) {
  const stroke = active ? 'var(--accent-ergo)' : 'currentColor';
  return (
    <svg width="32" height="28" viewBox="0 0 36 30" fill="none" aria-hidden="true">
      {type === 'CHAIR' && (
        <path
          d="M11 5 L12 18 L24 18 M12 18 L11 26 M23 18 L24 26 M12 22 L23.5 22"
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {type === 'TABLE' && (
        <path
          d="M6 10 L30 10 M9 10 L9 26 M27 10 L27 26 M9 14 L27 14"
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {type === 'SET' && (
        <>
          <path
            d="M6 9 L8 19 L15 19 M8 19 L7 26 M14 19 L15 26"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M18 12 L31 12 M20 12 L20 26 M29 12 L29 26"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {type === 'SINGLE_DESK' && (
        <path
          d="M7 9 L9 19 L15 19 M9 19 L8 26 M15 26 L28 26 M19 12 L31 12 M21 12 L21 26 M29 12 L29 26"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {type === 'DOUBLE_DESK' && (
        <>
          <path
            d="M4 11 L32 11 M6 11 L6 26 M30 11 L30 26 M6 15 L30 15"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M10 17 L10 26 M15 17 L15 26 M21 17 L21 26 M26 17 L26 26"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.7"
          />
        </>
      )}
    </svg>
  );
}

const SWATCHES: { id: TimberFinish; labelEn: string; labelAr: string; woodHex: string; frameHex: string }[] = [
  { id: 'OAK', labelEn: 'Natural Oak', labelAr: 'بلوط طبيعي', woodHex: '#B07D4F', frameHex: '#1F2422' },
  { id: 'BEECH', labelEn: 'Warm Beech', labelAr: 'زان دافئ', woodHex: '#D6B084', frameHex: '#2C3338' },
  { id: 'WALNUT', labelEn: 'Dark Walnut', labelAr: 'جوز داكن', woodHex: '#6F4E37', frameHex: '#171A19' },
  { id: 'WCAG_MATTE', labelEn: 'WCAG Matte', labelAr: 'مطفأ WCAG', woodHex: '#F6F7FA', frameHex: '#1B3BF5' },
];

export function MaterialSwatchPicker({
  value,
  onChange,
  locale,
}: {
  value: TimberFinish;
  onChange: (f: TimberFinish) => void;
  locale: 'en' | 'ar';
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {SWATCHES.map((sw) => {
        const active = value === sw.id;
        return (
          <button
            key={sw.id}
            type="button"
            onClick={() => onChange(sw.id)}
            title={locale === 'ar' ? sw.labelAr : sw.labelEn}
            className={`group flex flex-col items-center gap-1.5 p-2 rounded-lg transition-colors active:scale-[0.97] ${
              active ? 'bg-brand-soft ring-1 ring-brand' : 'bg-subtle hover:bg-subtle/80'
            }`}
          >
            <span
              className="relative w-7 h-7 rounded-full flex items-center justify-center shadow-sm"
              style={{
                background: `linear-gradient(135deg, ${sw.woodHex} 58%, ${sw.frameHex} 58%)`,
              }}
            >
              {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
            </span>
            <span className="text-xs font-medium text-ink-secondary truncate w-full text-center">
              {(locale === 'ar' ? sw.labelAr : sw.labelEn).split(' ')[1] ?? sw.labelEn}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function ParametricScrubber({
  label,
  value,
  baseValue,
  min,
  max,
  step = 1,
  unit = 'mm',
  onChange,
}: {
  label: string;
  value: number;
  baseValue?: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  const delta = baseValue !== undefined ? value - baseValue : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-ink-secondary">{label}</span>
        <div className="flex items-center gap-1.5 font-mono tabular-nums">
          {delta !== 0 && (
            <span className="text-cad font-semibold">
              {delta > 0 ? `+${delta}` : delta}
            </span>
          )}
          <span className="font-semibold text-ink-primary">
            {value} {unit}
          </span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cad-range"
      />
    </div>
  );
}
