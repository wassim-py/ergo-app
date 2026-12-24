'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Calculator, CheckCircle2, MapPin, MessageSquare } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import {
  AlgeriaWilayaMap,
  type WilayaLiveRecord,
} from '@/components/directorate/AlgeriaWilayaMap';
import { calculateEconomicRoi } from '@/lib/roi/calculator';
import { RadialGauge } from '@/components/ui/CadControls';

interface SurveyItem {
  id: string;
  respondentType: string;
  backPainScore: number;
  footContactOk: boolean;
  deskHeightFeel: string;
  defectReported: boolean;
  notes: string | null;
  createdAt: string;
  cohort: { name: string; nameAr: string | null; wilayaName: string; classroomLabel: string };
  chairAsset: { assetCode: string; sizeLabel: string } | null;
}

export default function DirectoratePage() {
  const { locale, t } = useAppSettings();
  const isAr = locale === 'ar';

  const [wilayas, setWilayas] = useState<WilayaLiveRecord[]>([]);
  const [selected, setSelected] = useState<WilayaLiveRecord | null>(null);
  const [surveys, setSurveys] = useState<SurveyItem[]>([]);

  const [classroomsCount, setClassroomsCount] = useState(120);
  const [studentsPerClassroom, setStudentsPerClassroom] = useState(30);
  const [unitCostFixedDzd, setUnitCostFixedDzd] = useState(9000);
  const [unitCostAdjustableDzd, setUnitCostAdjustableDzd] = useState(12000);
  const [annualSpinalCareCostDzd, setAnnualSpinalCareCostDzd] = useState(80000);

  useEffect(() => {
    Promise.all([
      fetch('/api/analytics/wilayas').then((r) => r.json()),
      fetch('/api/surveys').then((r) => r.json()),
    ]).then(([wData, sData]) => {
      const wList: WilayaLiveRecord[] = wData?.wilayas ?? [];
      setWilayas(wList);
      setSelected(wList.find((x) => x.code === '18') ?? wList[0] ?? null);
      setSurveys(sData?.surveys ?? []);
    });
  }, []);

  const roi = useMemo(
    () =>
      calculateEconomicRoi({
        classroomsCount,
        studentsPerClassroom,
        unitCostFixedDzd,
        unitCostAdjustableDzd,
        annualSpinalCareCostDzd,
      }),
    [
      classroomsCount,
      studentsPerClassroom,
      unitCostFixedDzd,
      unitCostAdjustableDzd,
      annualSpinalCareCostDzd,
    ]
  );

  const alertWilayas = useMemo(
    () => wilayas.filter((w) => w.complianceRate < 50).slice(0, 8),
    [wilayas]
  );

  const formatDzd = (val: number) =>
    `${new Intl.NumberFormat(isAr ? 'ar-DZ' : 'en-US').format(val)} ${isAr ? 'دج' : 'DZD'}`;

  const legacyTotalCost = roi.fixedTotalProcurementDzd + roi.healthcareSavingsDzd;
  const maxBar = Math.max(1, legacyTotalCost, roi.adjustableTotalProcurementDzd);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="space-y-1.5 pb-4 border-b border-hairline max-w-3xl">
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">{t.directorate.title}</h1>
          <p className="text-sm text-ink-secondary">{t.directorate.subtitle}</p>
        </div>

        {/* Interactive 58-Wilaya Atlas + Selected Wilaya Radial Inspector */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 rounded-xl border border-hairline bg-surface p-5 space-y-3 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base text-ink-primary">{t.directorate.mapTitle}</h2>
              <span className="text-xs font-mono text-ink-muted">
                {wilayas.filter((w) => w.hasLiveSurvey).length} / 58 {isAr ? 'ولاية نشطة' : 'Live Surveyed'}
              </span>
            </div>
            <AlgeriaWilayaMap
              wilayas={wilayas}
              selectedCode={selected?.code ?? '18'}
              onSelect={setSelected}
              locale={locale}
            />
          </div>

          <div className="xl:col-span-5 space-y-4">
            {selected && (
              <div className="rounded-xl border border-hairline bg-surface p-5 space-y-4 shadow-[var(--shadow-card)]">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-cad" />
                      <h3 className="font-bold text-lg text-ink-primary">
                        {selected.code} · {isAr ? selected.nameAr : selected.nameEn}
                      </h3>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      {selected.hasLiveSurvey
                        ? isAr
                          ? `${selected.liveCohortsCount} أفواج ميدانية مسجلة`
                          : `${selected.liveCohortsCount} live cohort(s) measured`
                        : isAr
                        ? 'بيانات مرجعية إقليمية'
                        : 'Regional anthropometric benchmark'}
                    </p>
                  </div>
                  <RadialGauge
                    value={selected.complianceRate}
                    label={isAr ? 'مطابقة' : 'Fit'}
                    size={78}
                    color={selected.complianceRate >= 70 ? 'var(--accent-ergo)' : selected.complianceRate >= 55 ? 'var(--accent-cad)' : 'var(--accent-warn)'}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-subtle">
                    <div className="text-ink-muted">{isAr ? 'متوسط القامة (ابتدائي)' : 'Mean Stature (Primary)'}</div>
                    <div className="font-mono font-semibold text-base tabular-nums mt-0.5">
                      {selected.meanStatureCm} cm
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-subtle">
                    <div className="text-ink-muted">{isAr ? 'التلاميذ المقاسون' : 'Measured Students'}</div>
                    <div className="font-mono font-semibold text-base tabular-nums mt-0.5">
                      {selected.liveStudentsCount > 0 ? selected.liveStudentsCount : `${selected.baselineSchoolsCount} ${isAr ? 'مدرسة' : 'schools'}`}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Link href="/cohorts" className="text-xs text-cad font-medium hover:underline">
                    {isAr ? 'إضافة فوج قياسات جديد →' : 'Launch Field Survey Cohort →'}
                  </Link>
                </div>
              </div>
            )}

            {/* Intervention Alerts */}
            <div className="rounded-xl border border-hairline bg-surface p-5 space-y-3 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm text-ink-primary">{t.directorate.alertsTitle}</h3>
                <AlertTriangle className="w-4 h-4 text-warn" />
              </div>
              <div className="divide-y divide-hairline max-h-52 overflow-y-auto text-xs">
                {alertWilayas.map((w) => (
                  <button
                    key={w.code}
                    type="button"
                    onClick={() => setSelected(w)}
                    className="w-full py-2.5 flex items-center justify-between text-start hover:bg-subtle/60 px-2 rounded"
                  >
                    <span className="font-medium text-ink-primary">
                      {w.code} · {isAr ? w.nameAr : w.nameEn}
                    </span>
                    <span className="font-mono text-danger font-semibold tabular-nums">
                      {w.complianceRate}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 5-Year ROI Calculator + Visual Cost Comparison + 90-Day Telemetry */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 rounded-xl border border-hairline bg-surface p-5 space-y-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2 font-semibold text-base text-ink-primary">
              <Calculator className="w-4 h-4 text-ergo" />
              <h2>{t.directorate.roiTitle}</h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-ink-secondary mb-1">{t.directorate.classroomsCount}</label>
                <input
                  type="number"
                  value={classroomsCount}
                  onChange={(e) => setClassroomsCount(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-ink-secondary mb-1">{t.directorate.studentsPerClass}</label>
                <input
                  type="number"
                  value={studentsPerClassroom}
                  onChange={(e) => setStudentsPerClassroom(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-ink-secondary mb-1">{t.directorate.unitCostFixed}</label>
                <input
                  type="number"
                  step="500"
                  value={unitCostFixedDzd}
                  onChange={(e) => setUnitCostFixedDzd(Number(e.target.value) || 1000)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-ink-secondary mb-1">{t.directorate.unitCostAdj}</label>
                <input
                  type="number"
                  step="500"
                  value={unitCostAdjustableDzd}
                  onChange={(e) => setUnitCostAdjustableDzd(Number(e.target.value) || 1000)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas font-mono tabular-nums"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-ink-secondary mb-1">{t.directorate.spinalCareCost}</label>
                <input
                  type="number"
                  step="1000"
                  value={annualSpinalCareCostDzd}
                  onChange={(e) => setAnnualSpinalCareCostDzd(Number(e.target.value) || 5000)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas font-mono tabular-nums"
                />
              </div>
            </div>

            {/* Visual 5-Year Cost Comparison Bars */}
            <div className="space-y-2.5 pt-2">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between font-medium">
                  <span className="text-ink-secondary">{isAr ? 'أثاث تقليدي ثابت + كلفة إعادة التصنيع والعلاج' : 'Legacy Fixed Rollout + Rework & Spinal Care'}</span>
                  <span className="font-mono text-danger tabular-nums">{formatDzd(legacyTotalCost)}</span>
                </div>
                <div className="h-3 rounded-full bg-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-danger transition-all duration-300"
                    style={{ width: `${Math.round((legacyTotalCost / maxBar) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between font-medium">
                  <span className="text-ink-secondary">{isAr ? 'أثاث إرغونومي (S/M/L أو قابل للتعديل)' : 'Ergonomic S/M/L & Adjustable Rollout'}</span>
                  <span className="font-mono text-ergo tabular-nums">{formatDzd(roi.adjustableTotalProcurementDzd)}</span>
                </div>
                <div className="h-3 rounded-full bg-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-ergo transition-all duration-300"
                    style={{ width: `${Math.round((roi.adjustableTotalProcurementDzd / maxBar) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-lg bg-ergo-soft">
                <div className="text-xs text-ergo font-medium">{t.directorate.netSavings}</div>
                <div className="font-mono font-bold text-lg text-ergo tabular-nums mt-1">
                  {formatDzd(roi.netSavings5YrDzd)}
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-cad-soft">
                <div className="text-xs text-cad font-medium">{t.directorate.wasteReduction}</div>
                <div className="font-mono font-bold text-lg text-cad tabular-nums mt-1">
                  {roi.wasteReductionPct}% ({formatDzd(roi.reworkWasteAvoidedDzd)})
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-timber-soft">
                <div className="text-xs text-timber font-medium">{t.directorate.healthCasesAvoided}</div>
                <div className="font-mono font-bold text-lg text-timber tabular-nums mt-1">
                  {roi.posturalCasesAvoided} {t.common.students}
                </div>
              </div>
            </div>
          </div>

          <div className="xl:col-span-5 rounded-xl border border-hairline bg-surface p-5 space-y-3 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base text-ink-primary flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-cad" />
                <span>{t.directorate.surveysTitle}</span>
              </h2>
              <span className="font-mono text-xs text-ink-muted">{surveys.length}</span>
            </div>

            <div className="divide-y divide-hairline max-h-80 overflow-y-auto text-xs">
              {surveys.map((sv) => (
                <div key={sv.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink-primary">
                      {isAr && sv.cohort.nameAr ? sv.cohort.nameAr : sv.cohort.name}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-ergo">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {sv.respondentType} · {sv.backPainScore}/5
                    </span>
                  </div>
                  <div className="text-ink-secondary">
                    {sv.chairAsset ? <span className="font-mono me-2">[{sv.chairAsset.assetCode}]</span> : null}
                    {sv.notes || sv.deskHeightFeel}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
