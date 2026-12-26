'use client';

import React from 'react';
import type { AnthropometricKey } from '@/lib/anthropometry/validation';

interface Props {
  activeField: AnthropometricKey;
  onSelectField: (field: AnthropometricKey) => void;
  values: Record<string, string>;
  locale: 'en' | 'ar';
}

const LANDMARK_META: Partial<
  Record<
    AnthropometricKey,
    { rule: string; labelEn: string; labelAr: string }
  >
> = {
  stature: { rule: 'EN 1729 Size Mark', labelEn: 'Standing Stature', labelAr: 'الطول الكلي (القامة)' },
  weightKg: { rule: 'EN 1729-2 Structural Load & Material', labelEn: 'Body Weight (kg)', labelAr: 'وزن التلميذ (كغ)' },
  sittingHeight: { rule: 'Trunk & Spine Envelope', labelEn: 'Sitting Height', labelAr: 'طول الجلوس' },
  poplitealHeight: { rule: 'R01 Seat Height (SH)', labelEn: 'Popliteal Height', labelAr: 'ارتفاع المأبض' },
  buttockPoplitealLen: { rule: 'R02 Seat Depth (SD)', labelEn: 'Buttock–Popliteal', labelAr: 'طول الأرداف–المأبض' },
  sittingElbowHeight: { rule: 'R08 Desk Height (DH)', labelEn: 'Sitting Elbow Height', labelAr: 'ارتفاع المرفق' },
  hipBreadthSit: { rule: 'R03 Seat Width (SW)', labelEn: 'Sitting Hip Breadth', labelAr: 'عرض الورك' },
  thighThickness: { rule: 'R10 Thigh Clearance (UTC)', labelEn: 'Thigh Thickness', labelAr: 'سمك الفخذ' },
  kneeHeightSit: { rule: 'Knee-to-Apron Verification', labelEn: 'Sitting Knee Height', labelAr: 'ارتفاع الركبة' },
  sittingShoulderHeight: { rule: 'R04 Backrest Height (BH)', labelEn: 'Sitting Shoulder', labelAr: 'ارتفاع الكتف' },
  buttockKneeLength: { rule: 'R11 Knee Depth (UKD)', labelEn: 'Buttock–Knee', labelAr: 'الأرداف–الركبة' },
};

export function AnatomicalBodyMap({ activeField, onSelectField, values, locale }: Props) {
  const isAr = locale === 'ar';
  const meta = LANDMARK_META[activeField] ?? LANDMARK_META.poplitealHeight!;

  const segCol = (key: AnthropometricKey) =>
    activeField === key ? '#E84C22' : '#1B3BF5';
  const segWidth = (key: AnthropometricKey) => (activeField === key ? 3.2 : 1.6);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-ink-primary">
            {isAr ? meta.labelAr : meta.labelEn}
          </div>
          <div className="text-xs font-mono text-cad">{meta.rule}</div>
        </div>
        <div className="px-2.5 py-1 rounded-lg bg-ergo-soft text-ergo font-mono text-sm font-bold tabular-nums">
          {values[activeField] || '—'} {activeField === 'weightKg' ? 'kg' : 'cm'}
        </div>
      </div>

      <div dir="ltr" className="rounded-xl bg-subtle p-3">
        <svg viewBox="0 0 420 260" className="w-full h-auto max-h-64 select-none">
          {/* Ground plane */}
          <line x1="20" y1="236" x2="400" y2="236" stroke="var(--border-strong)" strokeWidth="1.5" />

          {/* LEFT: STANDING FIGURE */}
          <g fill="var(--bg-surface)" stroke="var(--ink-secondary)" strokeWidth="1.8">
            <circle cx="95" cy="40" r="14" />
            <rect x="81" y="58" width="28" height="68" rx="9" />
            <line x1="87" y1="126" x2="85" y2="234" strokeWidth="7" strokeLinecap="round" />
            <line x1="103" y1="126" x2="105" y2="234" strokeWidth="7" strokeLinecap="round" />
            <line x1="76" y1="66" x2="68" y2="128" strokeWidth="5" strokeLinecap="round" />
            <line x1="114" y1="66" x2="122" y2="128" strokeWidth="5" strokeLinecap="round" />
          </g>

          {/* Standing Stature Calliper */}
          <g onClick={() => onSelectField('stature')} className="cursor-pointer">
            <line x1="46" y1="26" x2="46" y2="236" stroke={segCol('stature')} strokeWidth={segWidth('stature')} />
            <line x1="40" y1="26" x2="95" y2="26" stroke={segCol('stature')} strokeDasharray="3 3" />
            <circle cx="46" cy="130" r="5" fill={segCol('stature')} />
            <text x="24" y="134" textAnchor="middle" fill={segCol('stature')} className="font-mono text-[11px] font-bold">
              S
            </text>
          </g>

          {/* RIGHT: SEATED ERGONOMIC FIGURE */}
          <g fill="var(--bg-surface)" stroke="var(--ink-secondary)" strokeWidth="1.8">
            {/* Reference chair line */}
            <path d="M 225 100 L 225 162 L 296 162 M 234 162 L 234 236 M 288 162 L 288 236" fill="none" stroke="var(--ink-muted)" strokeWidth="1.8" />
            {/* Seated Torso + Head */}
            <circle cx="250" cy="70" r="14" />
            <rect x="236" y="88" width="28" height="66" rx="9" />
            {/* Thigh + Lower Leg */}
            <line x1="252" y1="152" x2="322" y2="152" strokeWidth="10" strokeLinecap="round" />
            <line x1="322" y1="152" x2="322" y2="232" strokeWidth="8" strokeLinecap="round" />
            {/* Upper Arm + Forearm */}
            <line x1="252" y1="96" x2="252" y2="132" strokeWidth="6" strokeLinecap="round" />
            <line x1="252" y1="132" x2="294" y2="132" strokeWidth="5.5" strokeLinecap="round" />
          </g>

          {/* Interactive Seated Landmark Calipers */}
          {/* Sitting Height */}
          <g onClick={() => onSelectField('sittingHeight')} className="cursor-pointer">
            <line x1="205" y1="56" x2="205" y2="156" stroke={segCol('sittingHeight')} strokeWidth={segWidth('sittingHeight')} />
            <circle cx="205" cy="105" r="5" fill={segCol('sittingHeight')} />
            <text x="193" y="109" textAnchor="end" fill={segCol('sittingHeight')} className="font-mono text-[11px] font-bold">
              SH
            </text>
          </g>

          {/* Sitting Shoulder Height */}
          <g onClick={() => onSelectField('sittingShoulderHeight')} className="cursor-pointer">
            <line x1="218" y1="90" x2="218" y2="156" stroke={segCol('sittingShoulderHeight')} strokeWidth={segWidth('sittingShoulderHeight')} />
            <circle cx="218" cy="122" r="4.5" fill={segCol('sittingShoulderHeight')} />
          </g>

          {/* Sitting Elbow Height */}
          <g onClick={() => onSelectField('sittingElbowHeight')} className="cursor-pointer">
            <line x1="274" y1="132" x2="274" y2="156" stroke={segCol('sittingElbowHeight')} strokeWidth={segWidth('sittingElbowHeight')} />
            <circle cx="274" cy="138" r="4.5" fill={segCol('sittingElbowHeight')} />
            <text x="284" y="128" fill={segCol('sittingElbowHeight')} className="font-mono text-[11px] font-bold">
              SEH
            </text>
          </g>

          {/* Popliteal Height */}
          <g onClick={() => onSelectField('poplitealHeight')} className="cursor-pointer">
            <line x1="306" y1="160" x2="306" y2="236" stroke={segCol('poplitealHeight')} strokeWidth={segWidth('poplitealHeight')} />
            <circle cx="306" cy="198" r="5" fill={segCol('poplitealHeight')} />
            <text x="298" y="202" textAnchor="end" fill={segCol('poplitealHeight')} className="font-mono text-[11px] font-bold">
              PH
            </text>
          </g>

          {/* Sitting Knee Height */}
          <g onClick={() => onSelectField('kneeHeightSit')} className="cursor-pointer">
            <line x1="344" y1="146" x2="344" y2="236" stroke={segCol('kneeHeightSit')} strokeWidth={segWidth('kneeHeightSit')} />
            <circle cx="344" cy="190" r="5" fill={segCol('kneeHeightSit')} />
            <text x="354" y="194" fill={segCol('kneeHeightSit')} className="font-mono text-[11px] font-bold">
              KH
            </text>
          </g>

          {/* Buttock-Popliteal Length */}
          <g onClick={() => onSelectField('buttockPoplitealLen')} className="cursor-pointer">
            <line x1="242" y1="176" x2="314" y2="176" stroke={segCol('buttockPoplitealLen')} strokeWidth={segWidth('buttockPoplitealLen')} />
            <circle cx="278" cy="176" r="4.5" fill={segCol('buttockPoplitealLen')} />
            <text x="278" y="191" textAnchor="middle" fill={segCol('buttockPoplitealLen')} className="font-mono text-[11px] font-bold">
              BPL
            </text>
          </g>

          {/* Thigh Thickness */}
          <g onClick={() => onSelectField('thighThickness')} className="cursor-pointer">
            <line x1="286" y1="142" x2="286" y2="160" stroke={segCol('thighThickness')} strokeWidth={segWidth('thighThickness')} />
            <circle cx="286" cy="151" r="4.5" fill={segCol('thighThickness')} />
          </g>

          {/* Buttock-Knee Length */}
          <g onClick={() => onSelectField('buttockKneeLength')} className="cursor-pointer">
            <line x1="240" y1="48" x2="332" y2="48" stroke={segCol('buttockKneeLength')} strokeWidth={segWidth('buttockKneeLength')} />
            <circle cx="286" cy="48" r="4.5" fill={segCol('buttockKneeLength')} />
            <text x="286" y="38" textAnchor="middle" fill={segCol('buttockKneeLength')} className="font-mono text-[11px] font-bold">
              BKL
            </text>
          </g>
        </svg>
      </div>

      {/* Quick Landmark Chips */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['stature', 'Stature'],
            ['weightKg', 'Weight (kg)'],
            ['poplitealHeight', 'Popliteal'],
            ['buttockPoplitealLen', 'BPL'],
            ['sittingElbowHeight', 'Elbow'],
            ['hipBreadthSit', 'Hip Breadth'],
            ['thighThickness', 'Thigh'],
            ['kneeHeightSit', 'Knee'],
          ] as [AnthropometricKey, string][]
        ).map(([key, short]) => (
          <button
            key={key}
            type="button"
            onClick={() => onSelectField(key)}
            className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
              activeField === key
                ? 'bg-ergo text-white'
                : 'bg-subtle text-ink-secondary hover:text-ink-primary'
            }`}
          >
            {short}
          </button>
        ))}
      </div>
    </div>
  );
}
