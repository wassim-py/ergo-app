'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Box,
  Building2,
  Calculator,
  Database,
  Factory,
  FileCode2,
  Scan,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import { BRAND_CONFIG } from '@/config/brand';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { MaterialSwatchPicker, ParametricScrubber, RadialGauge } from '@/components/ui/CadControls';
import {
  estimateExpectedWeightKg,
  inferStageFromAge,
  validateAndNormalizeStudent,
  type Stage,
} from '@/lib/anthropometry/validation';
import { computeFurnitureDimensions } from '@/lib/ergonomics/equations';
import { classifyEn1729Mark } from '@/lib/ergonomics/accommodation';
import { computeStructuralMaterialSpec } from '@/lib/ergonomics/materials';
import type { RenderMode, TimberFinish } from '@/components/studio3d/ParametricChairMesh';

const ParametricCanvas = dynamic(
  () => import('@/components/studio3d/ParametricCanvas'),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center text-sm text-ink-muted bg-subtle">
        Loading 3D Showcase Stage...
      </div>
    ),
  }
);

interface CohortSummary {
  id: string;
  name: string;
  nameAr: string | null;
  wilayaCode: string;
  wilayaName: string;
  schoolName: string;
  stage: Stage;
  classroomLabel: string;
  studentCount: number;
  designCount: number;
  surveyCount: number;
  meanStature: number;
  outliersCount: number;
  latestAccommodationRate: number | null;
}

export default function OverviewShowcasePage() {
  const { locale, t, theme } = useAppSettings();
  const isAr = locale === 'ar';

  const [cohorts, setCohorts] = useState<CohortSummary[]>([]);
  const [surveyCount, setSurveyCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Interactive Hero Morph State
  const [heroAge, setHeroAge] = useState<number>(10.5);
  const [heroRenderMode, setHeroRenderMode] = useState<RenderMode>('STUDIO');
  const [heroFinish, setHeroFinish] = useState<TimberFinish>('OAK');

  useEffect(() => {
    Promise.all([
      fetch('/api/cohorts').then((r) => r.json()),
      fetch('/api/surveys').then((r) => r.json()),
    ])
      .then(([cData, sData]) => {
        setCohorts(cData?.cohorts ?? []);
        setSurveyCount((sData?.surveys ?? []).length);
      })
      .finally(() => setLoading(false));
  }, []);

  // Derive realistic anthropometric student from slider age (3.5 -> 20 yrs: Kindergarten to University)
  const heroStage = useMemo(() => inferStageFromAge(heroAge), [heroAge]);
  const heroStudent = useMemo(() => {
    const stature = Number(Math.max(92, Math.min(186, 95 + (heroAge - 3.5) * 5.4)).toFixed(1));
    const popliteal = Number((stature * 0.258).toFixed(1));
    const weightKg = estimateExpectedWeightKg(stature, heroStage);
    return validateAndNormalizeStudent(
      {
        studentCode: `SIM-${heroAge.toFixed(1)}Y`,
        age: heroAge,
        sex: 'F',
        stature,
        weightKg,
        sittingHeight: Number((stature * 0.524).toFixed(1)),
        poplitealHeight: popliteal,
        buttockPoplitealLen: Number((stature * 0.273).toFixed(1)),
        sittingElbowHeight: Number((stature * 0.146).toFixed(1)),
        hipBreadthSit: Number((stature * 0.205).toFixed(1)),
        thighThickness: Number((stature * 0.088).toFixed(1)),
        kneeHeightSit: Number((popliteal + 8.0).toFixed(1)),
      },
      heroStage
    );
  }, [heroAge, heroStage]);

  const heroDims = useMemo(
    () => computeFurnitureDimensions([heroStudent], 'SET'),
    [heroStudent]
  );

  const heroMaterial = useMemo(
    () => computeStructuralMaterialSpec([heroStudent], heroStage, 'NONE', heroDims),
    [heroStudent, heroStage, heroDims]
  );

  const en1729 = useMemo(
    () => classifyEn1729Mark(heroStudent.poplitealHeight),
    [heroStudent.poplitealHeight]
  );

  const totalStudents = cohorts.reduce((a, c) => a + c.studentCount, 0);
  const rates = cohorts.map((c) => c.latestAccommodationRate).filter((v): v is number => v !== null);
  const avgAccommodation =
    rates.length > 0
      ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 10) / 10
      : 98.2;

  const hotspots = cohorts.filter(
    (c) => (c.latestAccommodationRate ?? 100) < 88 || c.outliersCount > 0
  );

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Flagship Asymmetric Brand Showcase Hero */}
        <section className="rounded-2xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
          <div className="grid grid-cols-1 xl:grid-cols-12">
            {/* Editorial Brand Story & Interactive Age Morph Controller */}
            <div className="xl:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <BrandLogo size="lg" variant="badge" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-xl tracking-tight text-ink-primary">
                        {isAr ? BRAND_CONFIG.name.ar : BRAND_CONFIG.name.en}
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-signal-graphic" aria-hidden="true" />
                    </div>
                    <div className="text-xs font-mono text-ink-muted mt-0.5">
                      {BRAND_CONFIG.standardsBadge}
                    </div>
                  </div>
                </div>

                {isAr ? (
                  <h1 className="text-3xl sm:text-4xl font-bold text-ink-primary leading-tight">
                    {t.overview.title}
                  </h1>
                ) : (
                  <h1 className="font-display text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-ink-primary leading-[1.08]">
                    Furniture engineered{' '}
                    <span className="text-brand">to the millimeter</span> of every student.
                  </h1>
                )}

                <p className="text-sm text-ink-secondary leading-relaxed max-w-xl">
                  {t.overview.subtitle}
                </p>
              </div>

              {/* Interactive Live Anthropometric Morph Widget */}
              <div className="rounded-xl bg-subtle p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-primary">
                    <Sparkles className="w-3.5 h-3.5 text-signal" />
                    <span>{t.overview.morphTitle}</span>
                  </span>
                  <span
                    className="px-2 py-0.5 rounded text-xs font-mono font-semibold text-white"
                    style={{ backgroundColor: en1729.colorHex }}
                  >
                    EN 1729 #{en1729.mark} · {isAr ? en1729.colorAr : en1729.colorEn}
                  </span>
                </div>

                <ParametricScrubber
                  label={`${t.overview.morphAgeLabel} (${heroStudent.stature} cm · ${heroStudent.weightKg} kg)`}
                  value={heroAge}
                  min={3.5}
                  max={20}
                  step={0.5}
                  unit={isAr ? 'سنة' : 'yrs'}
                  onChange={setHeroAge}
                />

                <div className="grid grid-cols-4 gap-2 pt-1 text-xs font-mono tabular-nums">
                  <div className="rounded-lg bg-surface p-2 text-center">
                    <div className="text-ink-muted">SH</div>
                    <div className="font-bold text-ergo">{heroDims.seatHeightMm} mm</div>
                  </div>
                  <div className="rounded-lg bg-surface p-2 text-center">
                    <div className="text-ink-muted">DH</div>
                    <div className="font-bold text-brand">{heroDims.deskHeightMm} mm</div>
                  </div>
                  <div className="rounded-lg bg-surface p-2 text-center">
                    <div className="text-ink-muted">{isAr ? 'الحمل' : 'Load'}</div>
                    <div className="font-bold text-timber">{heroMaterial.designStaticLoadKg} kg</div>
                  </div>
                  <div className="rounded-lg bg-surface p-2 text-center">
                    <div className="text-ink-muted">{isAr ? 'الهيكل' : 'Steel'}</div>
                    <div className="font-bold text-signal">Ø{heroMaterial.steelTubeDiaMm}×{heroMaterial.steelWallMm}</div>
                  </div>
                </div>
                <div className="text-[11px] text-ink-secondary flex flex-wrap items-center justify-between gap-1 pt-0.5">
                  <span className="font-semibold text-ink-primary">{t.stages[heroStage]}</span>
                  <span>{isAr ? heroMaterial.en1729LoadClassAr : heroMaterial.en1729LoadClass}</span>
                </div>
              </div>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-sm font-medium active:scale-[0.98] transition-all shadow-sm"
                >
                  <Box className="w-4 h-4" />
                  <span>{t.overview.actionOpenStudio}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <Link
                  href="/calculator"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ergo text-white text-sm font-medium active:scale-[0.98] transition-all shadow-sm"
                >
                  <Calculator className="w-4 h-4" />
                  <span>{t.overview.actionCalculator}</span>
                </Link>
                <Link
                  href="/cohorts"
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-subtle text-sm font-medium text-ink-primary hover:bg-canvas active:scale-[0.98] transition-all"
                >
                  <Database className="w-4 h-4 text-brand" />
                  <span>{t.overview.actionAddCohort}</span>
                </Link>
              </div>
            </div>

            {/* Right Interactive Live 3D Showcase Turntable Stage */}
            <div className="xl:col-span-6 flex flex-col border-t xl:border-t-0 xl:border-s border-hairline">
              <div className="relative flex-1 min-h-[380px]">
                <ParametricCanvas
                  dimensions={heroDims}
                  furnitureType="SET"
                  finish={heroFinish}
                  renderMode={heroRenderMode}
                  cameraPreset="PERSPECTIVE"
                  showDimensions
                  showMannequin
                  mannequinStudent={heroStudent}
                  tierAccentHex={en1729.colorHex}
                  autoRotate
                  darkStage={theme === 'dark'}
                  steelTubeDiaMm={heroMaterial.steelTubeDiaMm}
                />

                {/* Floating Top-End Showcase Toggle */}
                <div className="absolute top-3 end-3 z-10 flex items-center gap-1.5 hud-panel rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setHeroRenderMode('STUDIO')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium ${
                      heroRenderMode === 'STUDIO' ? 'bg-brand text-white' : 'text-ink-secondary'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>{t.studio.renderModes.STUDIO}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroRenderMode('XRAY')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium ${
                      heroRenderMode === 'XRAY' ? 'bg-signal-graphic text-white' : 'text-ink-secondary'
                    }`}
                  >
                    <Scan className="w-3.5 h-3.5" />
                    <span>{t.studio.renderModes.XRAY}</span>
                  </button>
                </div>
              </div>

              {/* Dedicated Material Swatch Bar (zero overlap with 3D dimension lines) */}
              <div className="border-t border-hairline bg-surface px-4 py-2.5">
                <MaterialSwatchPicker value={heroFinish} onChange={setHeroFinish} locale={locale} />
              </div>
            </div>
          </div>
        </section>

        {/* 4-Stage Engineering Pipeline Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              href: '/cohorts',
              icon: Database,
              title: t.nav.cohorts,
              metric: `${totalStudents} ${t.common.students}`,
              desc: isAr ? 'خريطة تشريحية تفاعلية، Excel وكاميرا معايرة' : 'Anatomical Body Map, Excel import & Camera Caliper',
              tone: 'text-cad',
            },
            {
              href: '/analytics',
              icon: BarChart3,
              title: t.nav.analytics,
              metric: 'P5 · P50 · P95',
              desc: isAr ? 'المدرج التكراري، الصندوق والانحدار الخطي' : 'Histogram, Sex Boxplot & Regression R²',
              tone: 'text-ergo',
            },
            {
              href: '/studio',
              icon: Box,
              title: t.nav.studio,
              metric: '12 ISO/EN Rules',
              desc: isAr ? 'أشعة X للعمود الفقري، S/M/L وذوو الاحتياجات' : 'X-Ray Spine, S/M/L Tiers & Inclusive ADA',
              tone: 'text-signal',
            },
            {
              href: '/factory',
              icon: FileCode2,
              title: t.nav.factory,
              metric: 'DXF · PDF · QR',
              desc: isAr ? 'مخططات AutoCAD مسقطية وشهادات مطابقة' : 'Layered .DXF CAD drawings & QR Certificates',
              tone: 'text-cad',
            },
          ].map((stage) => {
            const Icon = stage.icon;
            return (
              <Link
                key={stage.href}
                href={stage.href}
                className="rounded-xl border border-hairline bg-surface p-5 space-y-2 hover:border-strong transition-colors shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center justify-between">
                  <Icon className={`w-5 h-5 ${stage.tone}`} />
                  <span className="font-mono text-xs font-semibold text-ink-muted tabular-nums">
                    {loading ? '—' : stage.metric}
                  </span>
                </div>
                <div className="font-semibold text-base text-ink-primary">{stage.title}</div>
                <p className="text-xs text-ink-secondary leading-relaxed">{stage.desc}</p>
              </Link>
            );
          })}
        </section>

        {/* Operational Cohorts Matrix & Compliance Telemetry */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 rounded-xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
            <div className="px-5 py-4 border-b border-hairline flex items-center justify-between bg-subtle">
              <h2 className="font-semibold text-base text-ink-primary">{t.overview.recentCohorts}</h2>
              <Link
                href="/cohorts"
                className="text-xs font-medium text-cad hover:underline inline-flex items-center gap-1"
              >
                <span>{t.common.viewDetails}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-start">
                <thead className="border-b border-hairline text-xs text-ink-secondary bg-canvas">
                  <tr>
                    <th className="py-2.5 px-4 text-start font-medium">{t.common.cohort}</th>
                    <th className="py-2.5 px-3 text-start font-medium">{t.cohorts.wilaya}</th>
                    <th className="py-2.5 px-3 text-end font-mono font-medium">N</th>
                    <th className="py-2.5 px-3 text-end font-mono font-medium">{t.common.accommodated}</th>
                    <th className="py-2.5 px-4 text-end font-medium">{t.common.viewDetails}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {cohorts.map((c) => {
                    const acc = c.latestAccommodationRate ?? 0;
                    return (
                      <tr key={c.id} className="hover:bg-subtle/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-medium text-ink-primary">
                            {isAr && c.nameAr ? c.nameAr : c.name}
                          </div>
                          <div className="text-xs text-ink-muted">{c.schoolName}</div>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs tabular-nums">
                          {c.wilayaCode} · {c.wilayaName}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums font-medium">
                          {c.studentCount}
                        </td>
                        <td className="py-3 px-3 text-end">
                          <span
                            className={`inline-block px-2 py-0.5 rounded font-mono text-xs font-semibold tabular-nums ${
                              acc >= 90 ? 'text-ergo bg-ergo-soft' : 'text-cad bg-cad-soft'
                            }`}
                          >
                            {acc}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-end">
                          <div className="inline-flex items-center gap-3 text-xs font-medium">
                            <Link href={`/cohorts/${c.id}`} className="text-cad hover:underline">
                              {isAr ? 'البيانات' : 'Data'}
                            </Link>
                            <Link href={`/studio?cohortId=${c.id}`} className="text-ergo hover:underline">
                              3D
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-hairline bg-surface p-5 flex items-center gap-4 shadow-[var(--shadow-card)]">
              <RadialGauge value={avgAccommodation} label={isAr ? 'معدل' : 'Mean'} size={92} />
              <div className="space-y-1">
                <div className="text-sm font-semibold text-ink-primary">{t.overview.avgAccommodation}</div>
                <div className="text-xs text-ink-secondary">
                  {cohorts.length} {t.overview.totalCohorts} · {surveyCount} {t.overview.openSurveys}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link href="/directorate" className="inline-flex items-center gap-1 text-xs font-medium text-cad hover:underline">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{t.nav.directorate}</span>
                  </Link>
                  <Link href="/factory" className="inline-flex items-center gap-1 text-xs font-medium text-timber hover:underline">
                    <Factory className="w-3.5 h-3.5" />
                    <span>{t.nav.factory}</span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-hairline bg-surface p-5 space-y-3 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-base text-ink-primary">{t.overview.mismatchHotspots}</h2>
                <AlertTriangle className="w-4 h-4 text-warn" />
              </div>
              {hotspots.length === 0 ? (
                <p className="text-xs text-ink-secondary">
                  {isAr
                    ? 'جميع الأفواج فوق عتبة الملاءمة المعيارية (88%).'
                    : 'All surveyed classrooms exceed 88% ergonomic accommodation.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {hotspots.slice(0, 3).map((h) => (
                    <Link
                      key={h.id}
                      href={`/studio?cohortId=${h.id}`}
                      className="block p-3 rounded-lg bg-warn-soft text-xs hover:opacity-90"
                    >
                      <div className="font-medium text-ink-primary">
                        {isAr && h.nameAr ? h.nameAr : h.name}
                      </div>
                      <div className="font-mono text-warn mt-0.5">
                        {h.latestAccommodationRate ?? 0}% fit
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
