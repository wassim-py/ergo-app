'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Accessibility, HeartPulse, Printer, QrCode, Scale, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import {
  validateAndNormalizeStudent,
  type NormalizedStudentRecord,
  type SpecialNeedsProfile,
  type Stage,
} from '@/lib/anthropometry/validation';
import {
  buildClassroomSeatingMap,
  computeEn1729Distribution,
  type SeatingSlot,
} from '@/lib/ergonomics/accommodation';
import { getHealthAndMaterialAdvice } from '@/lib/ergonomics/equations';

interface CohortOption {
  id: string;
  name: string;
  nameAr: string | null;
  wilayaCode: string;
  classroomLabel: string;
  stage: Stage;
  sittingMinutes: number;
}

function WorkstationTopSvg({
  color,
  profile,
}: {
  color: string;
  profile: SpecialNeedsProfile;
}) {
  if (profile === 'WHEELCHAIR') {
    return (
      <svg width="40" height="34" viewBox="0 0 40 34" fill="none" aria-hidden="true">
        {/* Desk with curved front wheelchair belly cutout */}
        <path
          d="M 4 3 H 36 V 17 H 27 C 25 11 15 11 13 17 H 4 Z"
          fill={color}
          fillOpacity="0.2"
          stroke={color}
          strokeWidth="1.6"
        />
        {/* Wheelchair wheels + seat silhouette */}
        <rect x="13" y="19" width="14" height="10" rx="2" fill={color} fillOpacity="0.32" stroke={color} strokeWidth="1.3" />
        <line x1="10" y1="19" x2="10" y2="30" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="30" y1="19" x2="30" y2="30" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden="true">
      <rect x="4" y="3" width="28" height="14" rx="3" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.6" />
      <rect x="10" y="19" width="16" height="9" rx="2.5" fill={color} fillOpacity="0.32" stroke={color} strokeWidth="1.4" />
      <line x1="11" y1="29.5" x2="25" y2="29.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

const PROFILE_SHORT: Record<SpecialNeedsProfile, string> = {
  NONE: '',
  WHEELCHAIR: 'WC',
  MOTOR_SUPPORT: 'MTR',
  LUMBAR: 'LMB',
  LOW_VISION: 'VIS',
  ADHD: 'ADHD',
};

export default function ClassroomPage() {
  const { locale, t } = useAppSettings();
  const isAr = locale === 'ar';

  const [cohorts, setCohorts] = useState<CohortOption[]>([]);
  const [selectedCohortId, setSelectedCohortId] = useState('');
  const [activeCohort, setActiveCohort] = useState<CohortOption | null>(null);
  const [students, setStudents] = useState<NormalizedStudentRecord[]>([]);
  const [slots, setSlots] = useState<SeatingSlot[]>([]);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/cohorts')
      .then((r) => r.json())
      .then((d) => {
        const list: CohortOption[] = d?.cohorts ?? [];
        setCohorts(list);
        if (list[0]) setSelectedCohortId(list[0].id);
      });
  }, []);

  useEffect(() => {
    if (!selectedCohortId) return;
    fetch(`/api/cohorts/${selectedCohortId}`)
      .then((r) => r.json())
      .then(async (d) => {
        const c = d?.cohort;
        if (!c) return;
        setActiveCohort(c);
        const norm: NormalizedStudentRecord[] = (c.students ?? []).map(
          (s: Parameters<typeof validateAndNormalizeStudent>[0]) =>
            validateAndNormalizeStudent(s, c.stage)
        );
        setStudents(norm);
        const prefix = `${c.wilayaCode}${c.classroomLabel.replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase()}`;
        const map = buildClassroomSeatingMap(norm, prefix, 5);
        setSlots(map);

        const dbAssets = c.designs?.[0]?.chairAssets ?? [];
        const origin = window.location.origin;
        const generated: Record<string, string> = {};
        for (let i = 0; i < Math.min(12, map.length); i++) {
          const code = dbAssets[i]?.assetCode ?? map[i].assetCode;
          const url = `${origin}/chair/${encodeURIComponent(code)}`;
          generated[map[i].studentCode] = await QRCode.toDataURL(url, { width: 120, margin: 1 });
          map[i].assetCode = code;
        }
        setQrMap(generated);
      });
  }, [selectedCohortId]);

  const counts = useMemo(
    () => ({
      S: slots.filter((s) => s.tier === 'S').length,
      M: slots.filter((s) => s.tier === 'M').length,
      L: slots.filter((s) => s.tier === 'L').length,
      INCLUSIVE: slots.filter((s) => s.tier === 'INCLUSIVE').length,
    }),
    [slots]
  );

  const en1729Dist = useMemo(
    () => computeEn1729Distribution(students, 'SET'),
    [students]
  );

  const dominantInclusive: SpecialNeedsProfile = useMemo(() => {
    const found = students.find((s) => s.specialNeedsProfile !== 'NONE');
    return found?.specialNeedsProfile ?? 'NONE';
  }, [students]);

  const advice = useMemo(
    () =>
      getHealthAndMaterialAdvice(
        activeCohort?.sittingMinutes ?? 45,
        dominantInclusive,
        activeCohort?.stage ?? 'PRIMARY',
        students
      ),
    [activeCohort, dominantInclusive, students]
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-hairline">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-ink-primary">{t.classroom.title}</h1>
            <p className="text-sm text-ink-secondary">{t.classroom.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCohortId}
              onChange={(e) => setSelectedCohortId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-hairline bg-surface text-xs font-medium"
            >
              {cohorts.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr && c.nameAr ? c.nameAr : c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ergo text-white text-xs font-medium active:scale-[0.98]"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t.classroom.printStickers}</span>
            </button>
          </div>
        </div>

        {/* EN 1729 Bulk Classroom Procurement Banner + UNESCO Inclusive Equity Badge */}
        <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 rounded-xl border border-hairline bg-surface p-4 space-y-2.5 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink-primary">
                {t.studio.en1729Distribution} (EN 1729-1:2015)
              </span>
              <span className="font-mono text-xs font-semibold text-ergo">
                {en1729Dist.combinedAccommodationRate}% {t.common.accommodated}
              </span>
            </div>
            <p className="text-xs text-ink-secondary font-medium">
              {isAr ? en1729Dist.procurementSummaryAr : en1729Dist.procurementSummaryEn}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {en1729Dist.buckets.map((b) => (
                <span
                  key={b.markInfo.mark}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-subtle text-xs font-mono"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: b.markInfo.colorHex }}
                  />
                  <span className="font-bold text-ink-primary">{b.studentCount}×</span>
                  <span>
                    #{b.markInfo.mark} {isAr ? b.markInfo.colorAr : b.markInfo.colorEn}
                  </span>
                </span>
              ))}
              {en1729Dist.inclusiveBreakdown.map((inc) => (
                <span
                  key={inc.profile}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cad-soft text-cad text-xs font-semibold"
                >
                  <Accessibility className="w-3.5 h-3.5" />
                  <span>
                    {inc.count}× {t.specialNeeds[inc.profile]}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-xl border border-ergo/25 bg-ergo-soft/60 p-4 flex flex-col justify-between gap-2">
            <div className="flex items-start gap-2 text-xs font-bold text-ergo">
              <Accessibility className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{t.classroom.unescoInclusionBadge}</span>
            </div>
            <p className="text-[11px] text-ink-secondary leading-relaxed">
              {isAr
                ? 'تُدمج محطات الكراسي المتحركة وضعف البصر والدعم الحركي في الصفوف الأمامية والممرات العريضة (≥ 900 مم) جنباً إلى جنب مع الزملاء.'
                : 'Wheelchair, motor-support & low-vision desks are positioned in accessible front/aisle bays (≥ 900 mm turn path) alongside peers.'}
            </p>
          </div>
        </div>

        {/* Architectural Floorplan + Dynamic Stage × Weight Health & Material Advisor */}
        <div className="no-print grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 rounded-xl border border-hairline bg-surface p-5 space-y-4 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-base text-ink-primary">{t.classroom.seatingMapTitle}</h2>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0E7C5F]" /> S ({counts.S})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1B3BF5]" /> M ({counts.M})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C93B14]" /> L ({counts.L})
                </span>
                {counts.INCLUSIVE > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#7C3AED]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED]" /> Incl ({counts.INCLUSIVE})
                  </span>
                )}
              </div>
            </div>

            <div className="py-2 text-center text-xs font-mono rounded-lg bg-subtle text-ink-secondary">
              {t.classroom.frontBoard}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {slots.map((slot) => {
                const col = slot.tier === 'L' ? '#C93B14' : slot.colorHex;
                const badgeTxt =
                  slot.tier === 'INCLUSIVE'
                    ? PROFILE_SHORT[slot.specialNeedsProfile] || 'INC'
                    : slot.tier;
                return (
                  <Link
                    key={slot.studentCode}
                    href={`/chair/${encodeURIComponent(slot.assetCode)}`}
                    className={`p-2.5 rounded-lg transition-colors flex flex-col items-center text-center gap-1.5 ${
                      slot.tier === 'INCLUSIVE'
                        ? 'bg-cad-soft/60 ring-1 ring-[#7C3AED]/40 hover:bg-cad-soft'
                        : 'bg-subtle hover:bg-canvas'
                    }`}
                    title={
                      slot.specialNeedsProfile !== 'NONE'
                        ? t.specialNeeds[slot.specialNeedsProfile]
                        : `Size ${slot.tier} · EN 1729 #${slot.en1729Mark}`
                    }
                  >
                    <div className="w-full flex items-center justify-between gap-1">
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-white"
                        style={{ backgroundColor: col }}
                      >
                        {badgeTxt}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        R{slot.row}·C{slot.col}
                      </span>
                    </div>
                    <WorkstationTopSvg color={col} profile={slot.specialNeedsProfile} />
                    <div className="font-mono text-xs font-semibold text-ink-primary truncate w-full">
                      {slot.studentCode}
                    </div>
                    <div className="font-mono text-[11px] text-ink-secondary tabular-nums">
                      {slot.statureCm} cm · #{slot.en1729Mark}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-hairline bg-surface p-5 space-y-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2 font-semibold text-base text-ink-primary">
              <HeartPulse className="w-4 h-4 text-ergo" />
              <h2>{t.classroom.healthAdvisorTitle}</h2>
            </div>

            <div
              className={`p-3 rounded-lg text-xs leading-relaxed ${
                advice.sittingRiskLevel === 'HIGH'
                  ? 'bg-warn-soft text-warn'
                  : 'bg-ergo-soft text-ergo'
              }`}
            >
              {isAr ? advice.breakRecommendationAr : advice.breakRecommendationEn}
            </div>

            {advice.materialSpec && (
              <div className="p-3 rounded-lg bg-subtle space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-semibold text-ink-primary">
                  <span className="flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-cad" />
                    <span>{isAr ? 'مؤشر الوزن والتحمل' : 'Cohort Weight & Load'}</span>
                  </span>
                  <span className="font-mono text-cad">
                    {advice.materialSpec.designStaticLoadKg} kg
                  </span>
                </div>
                <div className="font-mono text-[11px] text-ink-secondary tabular-nums">
                  {isAr
                    ? `المتوسط ${advice.materialSpec.meanWeightKg} كغ · P95 ${advice.materialSpec.p95WeightKg} كغ · الأقصى ${advice.materialSpec.maxWeightKg} كغ`
                    : `Mean ${advice.materialSpec.meanWeightKg} kg · P95 ${advice.materialSpec.p95WeightKg} kg · Max ${advice.materialSpec.maxWeightKg} kg`}
                </div>
                {advice.materialSpec.weightEscalated && (
                  <div className="text-[11px] text-warn font-medium">
                    {isAr ? advice.materialSpec.escalationReasonAr : advice.materialSpec.escalationReasonEn}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-hairline">
              <div className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-cad" />
                <span>{isAr ? 'مواد التصنيع المعتمدة (EN 1729-2)' : 'Stage × Weight Materials (EN 1729-2)'}</span>
              </div>
              <ul className="space-y-1.5 text-xs text-ink-secondary list-disc ps-4">
                {(isAr ? advice.materialsAr : advice.materialsEn).map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Printable QR Chair Stickers Sheet */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base text-ink-primary flex items-center gap-2">
              <QrCode className="w-4 h-4 text-cad" />
              <span>{t.classroom.qrStickersTitle}</span>
            </h2>
            <span className="text-xs text-ink-muted">
              {isAr ? 'امسح الملصق لتسجيل استبيان الراحة بعد 90 يوماً' : 'Scan label to submit 90-day posture feedback'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {slots.slice(0, 12).map((slot) => (
              <div
                key={slot.assetCode}
                className="rounded-xl border border-hairline p-3 flex items-center gap-3 bg-surface print-sheet shadow-[var(--shadow-card)]"
              >
                {qrMap[slot.studentCode] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrMap[slot.studentCode]}
                    alt={slot.assetCode}
                    className="w-16 h-16 shrink-0 rounded bg-white p-1"
                  />
                ) : (
                  <div className="w-16 h-16 shrink-0 rounded bg-subtle" />
                )}
                <div className="min-w-0 space-y-1">
                  <span
                    className="inline-block px-2 py-0.5 rounded text-xs font-mono font-bold text-white"
                    style={{ backgroundColor: slot.tier === 'L' ? '#9A4D16' : slot.colorHex }}
                  >
                    {slot.tier === 'INCLUSIVE'
                      ? `INCL · ${PROFILE_SHORT[slot.specialNeedsProfile]}`
                      : `SIZE ${slot.tier} · #${slot.en1729Mark}`}
                  </span>
                  <div className="font-mono text-xs font-semibold truncate">{slot.assetCode}</div>
                  <Link
                    href={`/chair/${encodeURIComponent(slot.assetCode)}`}
                    className="no-print block text-xs text-cad hover:underline"
                  >
                    {isAr ? 'فتح الاستبيان' : 'Open QR Survey'}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
