'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Accessibility,
  AlertTriangle,
  BookOpen,
  Box,
  Calculator,
  CheckCircle2,
  Download,
  Eye,
  FileCode2,
  Layers,
  Printer,
  Ruler,
  Scale,
  Scan,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import {
  ALL_STAGES,
  estimateExpectedWeightKg,
  inferStageFromAge,
  validateAndNormalizeStudent,
  type Sex,
  type SpecialNeedsProfile,
  type Stage,
} from '@/lib/anthropometry/validation';
import {
  computeFurnitureDimensions,
  DEFAULT_ERGONOMIC_RULES,
  type AdaptiveOptions,
} from '@/lib/ergonomics/equations';
import {
  classifyEn1729Mark,
  EN1729_SIZE_MARKS,
} from '@/lib/ergonomics/accommodation';
import {
  computeStructuralMaterialSpec,
  STAGE_MATERIAL_TIERS,
} from '@/lib/ergonomics/materials';
import type { CameraPreset } from '@/components/studio3d/ParametricCanvas';
import type { RenderMode, TimberFinish } from '@/components/studio3d/ParametricChairMesh';
import { computePostureMetrics } from '@/components/studio3d/SeatedStudentMannequin';
import { CadBlueprint2D } from '@/components/studio3d/CadBlueprint2D';

const ParametricCanvas = dynamic(
  () => import('@/components/studio3d/ParametricCanvas'),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center text-sm text-ink-muted bg-subtle">
        Initializing 3D Ergonomic Simulator...
      </div>
    ),
  }
);

type CalcTab = 'STANDARD' | 'INCLUSIVE' | 'STANDARDS';
type ViewMode = RenderMode | 'BLUEPRINT';

const STAGE_DEFAULTS: Record<Stage, { age: number; stature: number }> = {
  KINDERGARTEN: { age: 4.5, stature: 105 },
  PRIMARY: { age: 9.0, stature: 134 },
  MIDDLE: { age: 13.0, stature: 156 },
  SECONDARY: { age: 16.5, stature: 171 },
  UNIVERSITY: { age: 20.0, stature: 176 },
};

function proportionsFromStature(stature: number, stage: Stage) {
  const ph = Number((stature * 0.258).toFixed(1));
  return {
    weightKg: estimateExpectedWeightKg(stature, stage),
    sittingHeight: Number((stature * 0.524).toFixed(1)),
    poplitealHeight: ph,
    buttockPoplitealLen: Number((stature * 0.272).toFixed(1)),
    sittingElbowHeight: Number((stature * 0.146).toFixed(1)),
    hipBreadthSit: Number((stature * 0.205).toFixed(1)),
    thighThickness: Number((stature * 0.088).toFixed(1)),
    kneeHeightSit: Number((ph + 8.0).toFixed(1)),
  };
}

export default function CalculatorAndStandardsPage() {
  const { locale, t, theme } = useAppSettings();
  const isAr = locale === 'ar';

  const [activeTab, setActiveTab] = useState<CalcTab>('STANDARD');
  const [viewMode, setViewMode] = useState<ViewMode>('STUDIO');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('PERSPECTIVE');
  const [showDimensions, setShowDimensions] = useState(true);
  const [showMannequin, setShowMannequin] = useState(true);
  const [downloading, setDownloading] = useState(false);

  // Student anthropometric inputs (Tab 1 & shared with Tab 2)
  const [stage, setStage] = useState<Stage>('PRIMARY');
  const [age, setAge] = useState<number>(9.0);
  const [sex, setSex] = useState<Sex>('M');
  const [stature, setStature] = useState<number>(134);
  const [weightKg, setWeightKg] = useState<number>(30.2);
  const [poplitealHeight, setPoplitealHeight] = useState<number>(34.6);
  const [buttockPoplitealLen, setButtockPoplitealLen] = useState<number>(36.4);
  const [sittingElbowHeight, setSittingElbowHeight] = useState<number>(19.6);
  const [hipBreadthSit, setHipBreadthSit] = useState<number>(27.5);
  const [thighThickness, setThighThickness] = useState<number>(11.8);
  const [sittingHeight, setSittingHeight] = useState<number>(70.2);
  const [kneeHeightSit, setKneeHeightSit] = useState<number>(42.6);

  // Inclusive / Universal Adaptive inputs (Tab 2)
  const [inclusiveProfile, setInclusiveProfile] = useState<SpecialNeedsProfile>('WHEELCHAIR');
  const [wcSeatHeight, setWcSeatHeight] = useState<number>(48);
  const [wcArmrestHeight, setWcArmrestHeight] = useState<number>(68);
  const [wcWidth, setWcWidth] = useState<number>(65);
  const [forwardReach, setForwardReach] = useState<number>(42);
  const [hasErgonomicCutout, setHasErgonomicCutout] = useState<boolean>(true);
  const [hasTiltableTop, setHasTiltableTop] = useState<boolean>(true);
  const [deskTiltDeg, setDeskTiltDeg] = useState<number>(15);
  const [hasAdjustableFootrest, setHasAdjustableFootrest] = useState<boolean>(true);
  const [hasHeadrestAndHarness, setHasHeadrestAndHarness] = useState<boolean>(true);
  const [hasActiveWobbleSeat, setHasActiveWobbleSeat] = useState<boolean>(true);

  function applyStagePreset(nextStage: Stage) {
    setStage(nextStage);
    const def = STAGE_DEFAULTS[nextStage];
    setAge(def.age);
    setStature(def.stature);
    const p = proportionsFromStature(def.stature, nextStage);
    setWeightKg(p.weightKg);
    setPoplitealHeight(p.poplitealHeight);
    setButtockPoplitealLen(p.buttockPoplitealLen);
    setSittingElbowHeight(p.sittingElbowHeight);
    setHipBreadthSit(p.hipBreadthSit);
    setThighThickness(p.thighThickness);
    setSittingHeight(p.sittingHeight);
    setKneeHeightSit(p.kneeHeightSit);
  }

  function applyAgeSlider(nextAge: number) {
    setAge(nextAge);
    const inferred = inferStageFromAge(nextAge);
    setStage(inferred);
    const estStature = Number(
      Math.max(88, Math.min(192, 96 + (nextAge - 3.5) * 5.4)).toFixed(1)
    );
    setStature(estStature);
    const p = proportionsFromStature(estStature, inferred);
    setWeightKg(p.weightKg);
    setPoplitealHeight(p.poplitealHeight);
    setButtockPoplitealLen(p.buttockPoplitealLen);
    setSittingElbowHeight(p.sittingElbowHeight);
    setHipBreadthSit(p.hipBreadthSit);
    setThighThickness(p.thighThickness);
    setSittingHeight(p.sittingHeight);
    setKneeHeightSit(p.kneeHeightSit);
  }

  function autoFillFromStature() {
    const p = proportionsFromStature(stature, stage);
    setWeightKg(p.weightKg);
    setPoplitealHeight(p.poplitealHeight);
    setButtockPoplitealLen(p.buttockPoplitealLen);
    setSittingElbowHeight(p.sittingElbowHeight);
    setHipBreadthSit(p.hipBreadthSit);
    setThighThickness(p.thighThickness);
    setSittingHeight(p.sittingHeight);
    setKneeHeightSit(p.kneeHeightSit);
  }

  const effectiveProfile: SpecialNeedsProfile =
    activeTab === 'INCLUSIVE' ? inclusiveProfile : 'NONE';

  const student = useMemo(
    () =>
      validateAndNormalizeStudent(
        {
          studentCode: activeTab === 'INCLUSIVE' ? `INC-${inclusiveProfile}` : `CALC-${stage.slice(0, 3)}`,
          age,
          sex,
          specialNeedsProfile: effectiveProfile,
          stature,
          weightKg,
          sittingHeight,
          poplitealHeight,
          buttockPoplitealLen,
          sittingElbowHeight,
          hipBreadthSit,
          thighThickness,
          kneeHeightSit,
          wheelchairSeatHeight: effectiveProfile === 'WHEELCHAIR' ? wcSeatHeight : null,
          wheelchairArmrestHeight: effectiveProfile === 'WHEELCHAIR' ? wcArmrestHeight : null,
          wheelchairWidth: effectiveProfile === 'WHEELCHAIR' ? wcWidth : null,
          forwardReach: effectiveProfile === 'WHEELCHAIR' ? forwardReach : null,
        },
        stage
      ),
    [
      activeTab,
      inclusiveProfile,
      stage,
      age,
      sex,
      effectiveProfile,
      stature,
      weightKg,
      sittingHeight,
      poplitealHeight,
      buttockPoplitealLen,
      sittingElbowHeight,
      hipBreadthSit,
      thighThickness,
      kneeHeightSit,
      wcSeatHeight,
      wcArmrestHeight,
      wcWidth,
      forwardReach,
    ]
  );

  const adaptiveOptions: AdaptiveOptions = useMemo(
    () => ({
      wheelchairSeatHeightCm: wcSeatHeight,
      wheelchairArmrestHeightCm: wcArmrestHeight,
      wheelchairWidthCm: wcWidth,
      forwardReachCm: forwardReach,
      hasErgonomicCutout,
      hasTiltableTop,
      deskTiltDeg,
      hasAdjustableFootrest,
      hasHeadrestAndHarness,
      hasActiveWobbleSeat,
    }),
    [
      wcSeatHeight,
      wcArmrestHeight,
      wcWidth,
      forwardReach,
      hasErgonomicCutout,
      hasTiltableTop,
      deskTiltDeg,
      hasAdjustableFootrest,
      hasHeadrestAndHarness,
      hasActiveWobbleSeat,
    ]
  );

  const dimensions = useMemo(
    () =>
      computeFurnitureDimensions(
        [student],
        'SET',
        DEFAULT_ERGONOMIC_RULES,
        effectiveProfile,
        activeTab === 'INCLUSIVE' ? adaptiveOptions : undefined
      ),
    [student, effectiveProfile, activeTab, adaptiveOptions]
  );

  const materialSpec = useMemo(
    () => computeStructuralMaterialSpec([student], stage, effectiveProfile, dimensions),
    [student, stage, effectiveProfile, dimensions]
  );

  const en1729 = useMemo(
    () => classifyEn1729Mark(student.poplitealHeight),
    [student.poplitealHeight]
  );

  const posture = useMemo(
    () => computePostureMetrics(student, dimensions),
    [student, dimensions]
  );

  const activeFinish: TimberFinish =
    effectiveProfile === 'LOW_VISION' ? 'WCAG_MATTE' : stage === 'KINDERGARTEN' ? 'BEECH' : 'OAK';

  async function handleDownloadDxf() {
    setDownloading(true);
    try {
      const title =
        activeTab === 'INCLUSIVE'
          ? `Qawam Inclusive ${inclusiveProfile} (${stage})`
          : `Qawam EN 1729 #${en1729.mark} (${stage} ${weightKg}kg)`;
      const res = await fetch('/api/dxf/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          furnitureType: 'SET',
          dimensionsMm: dimensions,
          standardRef:
            activeTab === 'INCLUSIVE'
              ? 'ISO 5970 / EN 1729-1/2 / UNESCO-UNICEF / ADA'
              : 'ISO 5970 / EN 1729-1/2',
          cohortLabel: `${stage} · ${age} yrs · ${weightKg} kg`,
          materialSpec,
        }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.dxf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  function jumpToMarkPreview(markIndex: number) {
    const m = EN1729_SIZE_MARKS[markIndex];
    if (!m) return;
    const midStature =
      m.mark === 0
        ? 90
        : m.mark === 1
        ? 105
        : m.mark === 2
        ? 116
        : m.mark === 3
        ? 132
        : m.mark === 4
        ? 146
        : m.mark === 5
        ? 162
        : m.mark === 6
        ? 174
        : 186;
    const nextAge =
      m.mark === 0 ? 4 : m.mark === 1 ? 5 : m.mark === 2 ? 6.5 : m.mark === 3 ? 8.5 : m.mark === 4 ? 10.5 : m.mark === 5 ? 13.5 : m.mark === 6 ? 16.5 : 20;
    const nextStage = inferStageFromAge(nextAge);
    setStage(nextStage);
    setAge(nextAge);
    setStature(midStature);
    const p = proportionsFromStature(midStature, nextStage);
    setWeightKg(p.weightKg);
    setPoplitealHeight(Number(((m.seatHeightMm - 20) / 10).toFixed(1)));
    setButtockPoplitealLen(p.buttockPoplitealLen);
    setSittingElbowHeight(p.sittingElbowHeight);
    setHipBreadthSit(p.hipBreadthSit);
    setThighThickness(p.thighThickness);
    setSittingHeight(p.sittingHeight);
    setKneeHeightSit(p.kneeHeightSit);
    setActiveTab('STANDARD');
  }

  function jumpToInclusiveSimulator(profile: SpecialNeedsProfile) {
    setInclusiveProfile(profile);
    setActiveTab('INCLUSIVE');
  }

  const tabs: { id: CalcTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'STANDARD', label: t.calculator.tabStandard, icon: Calculator },
    { id: 'INCLUSIVE', label: t.calculator.tabInclusive, icon: Accessibility },
    { id: 'STANDARDS', label: t.calculator.tabStandards, icon: BookOpen },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header + 3-Tab Switcher */}
        <div className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-hairline">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
              {t.calculator.title}
            </h1>
            <p className="text-sm text-ink-secondary">{t.calculator.subtitle}</p>
          </div>

          <div className="inline-flex flex-wrap rounded-xl bg-subtle p-1 gap-1 border border-hairline">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-brand text-white shadow-sm'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1 & TAB 2: LIVE 3-COLUMN INTERACTIVE CALCULATOR / INCLUSIVE SIMULATOR */}
        {activeTab !== 'STANDARDS' && (
          <div className="space-y-4">
            {activeTab === 'INCLUSIVE' && (
              <div className="rounded-xl bg-cad-soft border border-cad/20 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-cad">
                  <Accessibility className="w-4 h-4 shrink-0" />
                  <span>{t.calculator.unescoBadge}</span>
                </div>
                <span className="font-mono text-xs text-ink-secondary">
                  ISO 5970 · EN 1729-2 · ADA · Claim 5 &amp; 6
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              {/* LEFT INPUT DOCK */}
              <aside className="xl:col-span-3 rounded-2xl border border-hairline bg-surface p-4 space-y-4 shadow-[var(--shadow-card)]">
                {activeTab === 'STANDARD' ? (
                  <>
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-ink-primary">
                        {isAr ? 'بيانات التلميذ والقياسات' : 'Student Measurements'}
                      </h2>
                      <button
                        type="button"
                        onClick={autoFillFromStature}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-cad hover:underline"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{isAr ? 'تقدير آلي' : 'Auto-fit'}</span>
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block text-ink-secondary font-medium mb-1">
                          {t.cohorts.stage}
                        </label>
                        <select
                          value={stage}
                          onChange={(e) => applyStagePreset(e.target.value as Stage)}
                          className="w-full px-2.5 py-2 rounded-lg border border-hairline bg-canvas text-xs font-medium"
                        >
                          {ALL_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {t.stages[st]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="flex justify-between mb-1">
                          <label className="text-ink-secondary font-medium">{t.cohorts.age}</label>
                          <span className="font-mono font-bold text-cad tabular-nums">
                            {age} {isAr ? 'سنة' : 'yrs'}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={3.5}
                          max={22}
                          step={0.5}
                          value={age}
                          onChange={(e) => applyAgeSlider(Number(e.target.value))}
                          className="w-full accent-[var(--accent-brand)]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-ink-secondary font-medium mb-1">{t.cohorts.sex}</label>
                          <div className="grid grid-cols-2 gap-1 bg-subtle p-0.5 rounded-lg">
                            {(['M', 'F'] as Sex[]).map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setSex(s)}
                                className={`py-1 rounded-md text-xs font-medium ${
                                  sex === s ? 'bg-surface text-ink-primary shadow-sm' : 'text-ink-secondary'
                                }`}
                              >
                                {s === 'M' ? t.common.male : t.common.female}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="block text-ergo font-semibold mb-1 flex items-center gap-1">
                            <Scale className="w-3 h-3" />
                            <span>{t.cohorts.weightKg}</span>
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            min={10}
                            max={150}
                            value={weightKg}
                            onChange={(e) => setWeightKg(Number(e.target.value) || 25)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-ergo/50 bg-canvas font-mono font-semibold tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-hairline">
                        {[
                          { label: isAr ? 'القامة (سم)' : 'Stature (cm)', val: stature, set: setStature },
                          { label: isAr ? 'المأبض (سم)' : 'Popliteal (cm)', val: poplitealHeight, set: setPoplitealHeight },
                          { label: isAr ? 'طول الفخذ BPL' : 'Buttock-Pop', val: buttockPoplitealLen, set: setButtockPoplitealLen },
                          { label: isAr ? 'ارتفاع المرفق' : 'Sitting Elbow', val: sittingElbowHeight, set: setSittingElbowHeight },
                          { label: isAr ? 'عرض الورك' : 'Hip Breadth', val: hipBreadthSit, set: setHipBreadthSit },
                          { label: isAr ? 'سمك الفخذ' : 'Thigh Thick', val: thighThickness, set: setThighThickness },
                        ].map((item) => (
                          <div key={item.label}>
                            <label className="block text-[11px] text-ink-secondary mb-1 truncate" title={item.label}>
                              {item.label}
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              value={item.val}
                              onChange={(e) => item.set(Number(e.target.value) || 0)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas font-mono text-xs tabular-nums"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  /* TAB 2: INCLUSIVE & WHEELCHAIR CONTROLS */
                  <>
                    <h2 className="text-sm font-bold text-ink-primary">
                      {isAr ? 'إعدادات إمكانية الوصول والاحتياجات' : 'Accessibility & Inclusion Settings'}
                    </h2>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block text-ink-secondary font-medium mb-1">
                          {isAr ? 'فئة الاحتياج الخاص' : 'Disability / Inclusion Category'}
                        </label>
                        <select
                          value={inclusiveProfile}
                          onChange={(e) => setInclusiveProfile(e.target.value as SpecialNeedsProfile)}
                          className="w-full px-2.5 py-2 rounded-lg border border-hairline bg-canvas text-xs font-semibold"
                        >
                          {(
                            ['WHEELCHAIR', 'MOTOR_SUPPORT', 'LOW_VISION', 'ADHD', 'LUMBAR'] as SpecialNeedsProfile[]
                          ).map((sp) => (
                            <option key={sp} value={sp}>
                              {t.specialNeeds[sp]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-ink-secondary font-medium mb-1">{t.cohorts.stage}</label>
                          <select
                            value={stage}
                            onChange={(e) => applyStagePreset(e.target.value as Stage)}
                            className="w-full px-2 py-1.5 rounded-lg border border-hairline bg-canvas text-xs"
                          >
                            {ALL_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {t.stages[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-ergo font-semibold mb-1">{t.cohorts.weightKg}</label>
                          <input
                            type="number"
                            step="0.5"
                            value={weightKg}
                            onChange={(e) => setWeightKg(Number(e.target.value) || 35)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-ergo/50 bg-canvas font-mono tabular-nums"
                          />
                        </div>
                      </div>

                      {inclusiveProfile === 'WHEELCHAIR' && (
                        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-hairline">
                          <div>
                            <label className="block text-[11px] text-ink-secondary mb-1">
                              {t.measurements.wheelchairSeatHeight} ({t.common.cm})
                            </label>
                            <input
                              type="number"
                              value={wcSeatHeight}
                              onChange={(e) => setWcSeatHeight(Number(e.target.value) || 48)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas font-mono tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-ink-secondary mb-1">
                              {t.measurements.wheelchairArmrestHeight} ({t.common.cm})
                            </label>
                            <input
                              type="number"
                              value={wcArmrestHeight}
                              onChange={(e) => setWcArmrestHeight(Number(e.target.value) || 68)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas font-mono tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-ink-secondary mb-1">
                              {t.measurements.wheelchairWidth} ({t.common.cm})
                            </label>
                            <input
                              type="number"
                              value={wcWidth}
                              onChange={(e) => setWcWidth(Number(e.target.value) || 65)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas font-mono tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-ink-secondary mb-1">
                              {t.measurements.forwardReach} ({t.common.cm})
                            </label>
                            <input
                              type="number"
                              value={forwardReach}
                              onChange={(e) => setForwardReach(Number(e.target.value) || 42)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas font-mono tabular-nums"
                            />
                          </div>
                        </div>
                      )}

                      {/* Adaptive Feature Switches */}
                      <div className="space-y-2 pt-2 border-t border-hairline">
                        {inclusiveProfile === 'WHEELCHAIR' && (
                          <label className="flex items-center justify-between gap-2 p-2 rounded-lg bg-subtle cursor-pointer">
                            <span className="font-medium text-ink-primary">{t.calculator.ergonomicCutout}</span>
                            <input
                              type="checkbox"
                              checked={hasErgonomicCutout}
                              onChange={(e) => setHasErgonomicCutout(e.target.checked)}
                              className="accent-[var(--accent-brand)] w-4 h-4"
                            />
                          </label>
                        )}
                        {(inclusiveProfile === 'WHEELCHAIR' ||
                          inclusiveProfile === 'MOTOR_SUPPORT' ||
                          inclusiveProfile === 'LOW_VISION') && (
                          <div className="p-2 rounded-lg bg-subtle space-y-1.5">
                            <label className="flex items-center justify-between gap-2 cursor-pointer">
                              <span className="font-medium text-ink-primary">{t.calculator.tiltableSurface}</span>
                              <input
                                type="checkbox"
                                checked={hasTiltableTop}
                                onChange={(e) => setHasTiltableTop(e.target.checked)}
                                className="accent-[var(--accent-brand)] w-4 h-4"
                              />
                            </label>
                            {hasTiltableTop && (
                              <div className="flex items-center gap-2">
                                <input
                                  type="range"
                                  min={0}
                                  max={inclusiveProfile === 'LOW_VISION' ? 30 : 25}
                                  value={deskTiltDeg}
                                  onChange={(e) => setDeskTiltDeg(Number(e.target.value))}
                                  className="flex-1 accent-[var(--accent-brand)]"
                                />
                                <span className="font-mono font-bold text-cad w-8 text-end">
                                  {deskTiltDeg}°
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                        {inclusiveProfile === 'MOTOR_SUPPORT' && (
                          <>
                            <label className="flex items-center justify-between gap-2 p-2 rounded-lg bg-subtle cursor-pointer">
                              <span className="font-medium text-ink-primary">{t.calculator.adjustableFootrest}</span>
                              <input
                                type="checkbox"
                                checked={hasAdjustableFootrest}
                                onChange={(e) => setHasAdjustableFootrest(e.target.checked)}
                                className="accent-[var(--accent-brand)] w-4 h-4"
                              />
                            </label>
                            <label className="flex items-center justify-between gap-2 p-2 rounded-lg bg-subtle cursor-pointer">
                              <span className="font-medium text-ink-primary">{t.calculator.headrestHarness}</span>
                              <input
                                type="checkbox"
                                checked={hasHeadrestAndHarness}
                                onChange={(e) => setHasHeadrestAndHarness(e.target.checked)}
                                className="accent-[var(--accent-brand)] w-4 h-4"
                              />
                            </label>
                          </>
                        )}
                        {inclusiveProfile === 'ADHD' && (
                          <label className="flex items-center justify-between gap-2 p-2 rounded-lg bg-subtle cursor-pointer">
                            <span className="font-medium text-ink-primary">{t.calculator.activeWobbleSeat}</span>
                            <input
                              type="checkbox"
                              checked={hasActiveWobbleSeat}
                              onChange={(e) => setHasActiveWobbleSeat(e.target.checked)}
                              className="accent-[var(--accent-brand)] w-4 h-4"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {student.hasOutlierWarning && (
                  <div className="p-2.5 rounded-lg bg-warn-soft text-warn text-[11px] flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{student.outlierNotes[0]}</span>
                  </div>
                )}
              </aside>

              {/* CENTER 3D / 2D SIMULATION VIEWPORT */}
              <section className="xl:col-span-6 flex flex-col rounded-2xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)] min-h-[520px]">
                {/* Stage Mode Bar */}
                <div className="no-print px-3.5 py-2.5 border-b border-hairline bg-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="inline-flex rounded-lg bg-surface p-0.5 gap-0.5 border border-hairline">
                    {(
                      [
                        ['STUDIO', t.studio.renderModes.STUDIO, Box],
                        ['XRAY', t.studio.renderModes.XRAY, Scan],
                        ['WIREFRAME', t.studio.renderModes.WIREFRAME, Layers],
                        ['BLUEPRINT', t.studio.renderModes.BLUEPRINT, FileCode2],
                      ] as const
                    ).map(([id, lbl, Icon]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setViewMode(id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium ${
                          viewMode === id ? 'bg-cad text-white' : 'text-ink-secondary hover:text-ink-primary'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{lbl}</span>
                      </button>
                    ))}
                  </div>

                  {viewMode !== 'BLUEPRINT' && (
                    <div className="flex items-center gap-1">
                      {(['PERSPECTIVE', 'SIDE', 'FRONT', 'TOP'] as CameraPreset[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setCameraPreset(p)}
                          className={`px-2 py-1 rounded text-[11px] font-medium ${
                            cameraPreset === p ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-surface'
                          }`}
                        >
                          {p === 'PERSPECTIVE'
                            ? t.studio.camPerspective
                            : p === 'SIDE'
                            ? t.studio.camSide
                            : p === 'FRONT'
                            ? t.studio.camFront
                            : t.studio.camTop}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setShowDimensions((v) => !v)}
                        className={`p-1.5 rounded ${showDimensions ? 'bg-ergo-soft text-ergo' : 'text-ink-muted'}`}
                        title={t.studio.showDimensions}
                      >
                        <Ruler className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowMannequin((v) => !v)}
                        className={`p-1.5 rounded ${showMannequin ? 'bg-ergo-soft text-ergo' : 'text-ink-muted'}`}
                        title={t.studio.showMannequin}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-h-[460px] relative">
                  {viewMode === 'BLUEPRINT' ? (
                    <CadBlueprint2D
                      dimensions={dimensions}
                      furnitureType="SET"
                      title={
                        activeTab === 'INCLUSIVE'
                          ? `${t.specialNeeds[inclusiveProfile]}`
                          : `EN 1729 #${en1729.mark} · ${stage}`
                      }
                      cohortLabel={`${age} yrs · ${stature} cm · ${weightKg} kg`}
                      locale={locale}
                      materialSpec={materialSpec}
                    />
                  ) : (
                    <ParametricCanvas
                      dimensions={dimensions}
                      furnitureType="SET"
                      finish={activeFinish}
                      renderMode={viewMode}
                      cameraPreset={cameraPreset}
                      showDimensions={showDimensions}
                      showMannequin={showMannequin}
                      mannequinStudent={student}
                      tierAccentHex={en1729.colorHex}
                      darkStage={theme === 'dark'}
                      steelTubeDiaMm={materialSpec.steelTubeDiaMm}
                    />
                  )}
                </div>
              </section>

              {/* RIGHT COMPUTED DIMENSIONS & EN 1729-2 MATERIAL DOCK */}
              <aside className="xl:col-span-3 rounded-2xl border border-hairline bg-surface p-4 space-y-4 shadow-[var(--shadow-card)]">
                {/* Top Standard / Compliance Badge */}
                {activeTab === 'INCLUSIVE' ? (
                  <div className="p-3 rounded-xl bg-ergo-soft border border-ergo/20 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-ergo shrink-0 mt-0.5" />
                    <div className="text-xs font-semibold text-ergo leading-snug">
                      {t.calculator.unicefVerified}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-subtle">
                    <span className="text-xs font-medium text-ink-secondary">
                      EN 1729-1:2015
                    </span>
                    <span
                      className="px-2.5 py-1 rounded-md text-xs font-mono font-bold text-white"
                      style={{ backgroundColor: en1729.colorHex }}
                    >
                      #{en1729.mark} · {isAr ? en1729.colorAr : en1729.colorEn}
                    </span>
                  </div>
                )}

                {/* Recommended Dimensions Table */}
                <div className="space-y-1.5 text-xs">
                  <div className="font-bold text-ink-primary">
                    {activeTab === 'INCLUSIVE'
                      ? isAr ? 'الأبعاد والمواصفات التكيفية (مم)' : 'Adaptive Specification (mm)'
                      : isAr ? 'الأبعاد الأرغونومية الموصى بها' : 'Recommended Dimensions (mm)'}
                  </div>
                  <div className="divide-y divide-hairline rounded-xl border border-hairline overflow-hidden">
                    {(activeTab === 'INCLUSIVE' && inclusiveProfile === 'WHEELCHAIR'
                      ? [
                          [isAr ? 'ارتفاع الطاولة (قابل للتعديل)' : 'Desk Height (Adj.)', `${dimensions.deskHeightMm} mm (650–850)`],
                          [isAr ? 'عرض فتحة الولوج Cw' : 'Open Access Width Cw', `${dimensions.wheelchairAccessWidthMm ?? 780} mm`],
                          [isAr ? 'عمق خلوص الركبة' : 'Knee Clearance Depth', `${dimensions.wheelchairKneeDepthMm ?? 500} mm`],
                          [isAr ? 'ارتفاع الخلوص السفلي' : 'Under-Clearance UTC', `${dimensions.underDeskThighClearMm} mm`],
                          [
                            isAr ? 'التجويف الأمامي المنحني' : 'Ergonomic Cutout',
                            dimensions.ergonomicCutoutWidthMm
                              ? `${dimensions.ergonomicCutoutWidthMm}×${dimensions.ergonomicCutoutDepthMm} mm`
                              : isAr ? 'معطّل' : 'Off',
                          ],
                          [isAr ? 'زاوية ميلان السطح' : 'Surface Tilt Angle', `${dimensions.deskTiltDeg}°`],
                        ]
                      : [
                          [isAr ? 'ارتفاع المقعد (SH)' : 'Seat Height (SH)', `${dimensions.seatHeightMm} mm`],
                          [isAr ? 'ارتفاع الطاولة (DH)' : 'Desk Height (DH)', `${dimensions.deskHeightMm} mm`],
                          [isAr ? 'عمق المقعد (SD)' : 'Seat Depth (SD)', `${dimensions.seatDepthMm} mm`],
                          [isAr ? 'عرض المقعد (SW)' : 'Seat Width (SW)', `${dimensions.seatWidthMm} mm`],
                          [isAr ? 'خلوص الفخذين (UTC)' : 'Thigh Clearance (UTC)', `${dimensions.underDeskThighClearMm} mm`],
                          [
                            isAr ? 'ميل المسند / الطاولة' : 'Backrest / Desk Tilt',
                            `${dimensions.backrestAngleDeg}° / ${dimensions.deskTiltDeg}°`,
                          ],
                        ]
                    ).map(([lbl, val]) => (
                      <div key={lbl} className="flex items-center justify-between px-3 py-2 bg-canvas/50">
                        <span className="text-ink-secondary">{lbl}</span>
                        <span className="font-mono font-bold text-ink-primary tabular-nums">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Biomechanics Check Pills */}
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div
                    className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 ${
                      posture.footContactOk ? 'bg-ergo-soft text-ergo' : 'bg-danger-soft text-danger'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'الركبة' : 'Knee'}: {posture.kneeAngleDeg}°</span>
                  </div>
                  <div
                    className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 ${
                      posture.thighClearanceOk ? 'bg-ergo-soft text-ergo' : 'bg-danger-soft text-danger'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'الكوع' : 'Elbow'}: {posture.elbowAngleDeg}°</span>
                  </div>
                </div>

                {/* EN 1729-2 Weight × Stage Material Spec Card */}
                <div className="rounded-xl border border-hairline bg-subtle p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-ink-primary flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-timber" />
                      <span>{t.studio.weightMaterialTitle}</span>
                    </span>
                    <span className="font-mono font-bold text-cad tabular-nums whitespace-nowrap shrink-0">
                      {materialSpec.designStaticLoadKg} kg
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-ergo">
                    {isAr ? materialSpec.en1729LoadClassAr : materialSpec.en1729LoadClass}
                  </div>
                  {materialSpec.weightEscalated && (
                    <div className="p-2 rounded-lg bg-warn-soft text-warn text-[11px] leading-snug">
                      {isAr ? materialSpec.escalationReasonAr : materialSpec.escalationReasonEn}
                    </div>
                  )}
                  <ul className="space-y-1 text-[11px] text-ink-secondary leading-snug">
                    <li>
                      <strong className="text-ink-primary">{isAr ? 'السطح:' : 'Top:'}</strong>{' '}
                      {isAr ? materialSpec.desktopMaterialAr : materialSpec.desktopMaterialEn}
                    </li>
                    <li>
                      <strong className="text-ink-primary">{isAr ? 'الهيكل:' : 'Frame:'}</strong>{' '}
                      {isAr ? materialSpec.chairFrameSpecAr : materialSpec.chairFrameSpecEn}
                    </li>
                    {materialSpec.inclusiveAddonsEn.length > 0 && (
                      <li className="text-cad font-medium">
                        • {isAr ? materialSpec.inclusiveAddonsAr[0] : materialSpec.inclusiveAddonsEn[0]}
                      </li>
                    )}
                  </ul>
                </div>

                {/* Action Export Buttons */}
                <div className="no-print space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={handleDownloadDxf}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold active:scale-[0.98]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloading ? t.common.loading : t.calculator.downloadQuickDxf}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-hairline bg-subtle text-ink-primary text-xs font-medium hover:bg-canvas"
                  >
                    <Printer className="w-3.5 h-3.5 text-timber" />
                    <span>{t.calculator.printSpec}</span>
                  </button>
                </div>
              </aside>
            </div>
          </div>
        )}

        {/* TAB 3: OFFICIAL EN 1729-1/2 & UNESCO/UNICEF ACCESSIBILITY REFERENCE GUIDE */}
        {activeTab === 'STANDARDS' && (
          <div className="space-y-6">
            {/* 1. Official EN 1729-1:2015 Size Marks Table (Sizes 0–7) */}
            <section className="rounded-2xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
              <div className="px-5 py-4 border-b border-hairline bg-subtle flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-base text-ink-primary">{t.calculator.en1729TableTitle}</h2>
                <span className="font-mono text-xs text-ink-muted">EN 1729-1:2015 · Sizes 0–7</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-canvas border-b border-hairline text-ink-secondary">
                    <tr>
                      <th className="py-2.5 px-4 text-start font-mono">{isAr ? 'المقاس' : 'Size'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'الرمز اللوني الرسمي' : 'Official Color'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'الفئة العمرية' : 'Age Band'}</th>
                      <th className="py-2.5 px-3 text-end font-mono">{isAr ? 'طول الطالب (سم)' : 'Stature (cm)'}</th>
                      <th className="py-2.5 px-3 text-end font-mono">{isAr ? 'ارتفاع الكرسي (مم)' : 'Chair H (mm)'}</th>
                      <th className="py-2.5 px-3 text-end font-mono">{isAr ? 'ارتفاع الطاولة (مم)' : 'Desk H (mm)'}</th>
                      <th className="py-2.5 px-4 text-end">{isAr ? 'محاكاة' : 'Action'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {EN1729_SIZE_MARKS.map((m, idx) => (
                      <tr key={m.mark} className="hover:bg-subtle/50">
                        <td className="py-2.5 px-4 font-mono font-bold text-ink-primary">#{m.mark}</td>
                        <td className="py-2.5 px-3">
                          <span className="inline-flex items-center gap-2 font-medium">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: m.colorHex }}
                            />
                            <span>{isAr ? m.colorAr : m.colorEn}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-ink-secondary">{isAr ? m.ageRangeAr : m.ageRangeEn}</td>
                        <td className="py-2.5 px-3 text-end font-mono tabular-nums">{m.statureRangeCm}</td>
                        <td className="py-2.5 px-3 text-end font-mono font-bold text-ergo tabular-nums">{m.seatHeightMm}</td>
                        <td className="py-2.5 px-3 text-end font-mono font-bold text-cad tabular-nums">{m.deskHeightMm}</td>
                        <td className="py-2.5 px-4 text-end">
                          <button
                            type="button"
                            onClick={() => jumpToMarkPreview(idx)}
                            className="px-2.5 py-1 rounded-md bg-brand-soft text-brand font-semibold hover:bg-brand hover:text-white transition-colors"
                          >
                            {t.calculator.previewIn3d}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 2. Wrong vs. Right Posture Visual Comparison */}
            <section className="rounded-2xl border border-hairline bg-surface p-5 space-y-4 shadow-[var(--shadow-card)]">
              <h2 className="font-bold text-base text-ink-primary">{t.calculator.postureCompareTitle}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-danger/25 bg-danger-soft/40 p-4 space-y-3">
                  <div className="font-bold text-sm text-danger flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{t.calculator.wrongPostureTitle}</span>
                  </div>
                  <div dir="ltr" className="rounded-lg bg-surface p-3 flex justify-center">
                    <svg viewBox="0 0 260 170" className="w-full max-w-[260px] h-40">
                      <line x1="20" y1="154" x2="240" y2="154" stroke="var(--border-strong)" strokeWidth="1.5" />
                      {/* Oversized Chair & Low Desk */}
                      <path d="M 65 82 L 65 110 L 122 110 M 72 110 L 72 154 M 118 110 L 118 154" stroke="#B91C1C" strokeWidth="2.5" fill="none" />
                      <path d="M 145 96 L 222 96 M 155 96 L 155 154 M 212 96 L 212 154" stroke="#B91C1C" strokeWidth="2.5" fill="none" />
                      {/* Slouched Spine & Dangling Feet */}
                      <circle cx="115" cy="46" r="11" fill="none" stroke="#B91C1C" strokeWidth="2.2" />
                      <path d="M 110 57 Q 80 76 86 105 L 128 106 L 132 136" fill="none" stroke="#B91C1C" strokeWidth="3.5" strokeLinecap="round" />
                      <text x="140" y="142" fill="#B91C1C" className="font-mono text-[10px] font-bold">Feet Dangling</text>
                      <text x="32" y="64" fill="#B91C1C" className="font-mono text-[10px] font-bold">Kyphosis</text>
                    </svg>
                  </div>
                  <ul className="space-y-1 text-xs text-ink-secondary list-disc ps-4">
                    <li>{isAr ? 'انحناء الظهر والرقبة للأمام وإجهاد الفقرات القطنية' : 'Forward spinal flexion, cervical strain & unsupported lumbar curve'}</li>
                    <li>{isAr ? 'تدلي القدمين وانضغاط الأوعية الدموية خلف الركبة' : 'Dangling feet causing popliteal nerve & vascular compression'}</li>
                    <li>{isAr ? 'رفع الكتفين أو هبوطهما بسبب طاولة غير متناسبة' : 'Elevated shoulders or cramped thighs from mismatched desk height'}</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-ergo/25 bg-ergo-soft/40 p-4 space-y-3">
                  <div className="font-bold text-sm text-ergo flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.calculator.rightPostureTitle}</span>
                  </div>
                  <div dir="ltr" className="rounded-lg bg-surface p-3 flex justify-center">
                    <svg viewBox="0 0 260 170" className="w-full max-w-[260px] h-40">
                      <line x1="20" y1="154" x2="240" y2="154" stroke="var(--border-strong)" strokeWidth="1.5" />
                      {/* Matched Chair & Desk */}
                      <path d="M 70 68 L 70 112 L 122 112 M 76 112 L 76 154 M 118 112 L 118 154" stroke="#0E7C5F" strokeWidth="2.5" fill="none" />
                      <path d="M 142 84 L 222 84 M 152 84 L 152 154 M 212 84 L 212 154" stroke="#1B3BF5" strokeWidth="2.5" fill="none" />
                      {/* Upright 90-deg Posture */}
                      <circle cx="88" cy="44" r="11" fill="none" stroke="#0E7C5F" strokeWidth="2.2" />
                      <path d="M 88 56 L 86 108 L 130 108 L 130 152 L 146 152" fill="none" stroke="#0E7C5F" strokeWidth="3.5" strokeLinecap="round" />
                      <path d="M 88 66 L 94 84 L 160 82" fill="none" stroke="#1B3BF5" strokeWidth="2.8" strokeLinecap="round" />
                      <text x="136" y="128" fill="#0E7C5F" className="font-mono text-[10px] font-bold">90° Knee</text>
                      <text x="150" y="75" fill="#1B3BF5" className="font-mono text-[10px] font-bold">90° Elbow</text>
                      <text x="148" y="148" fill="#0E7C5F" className="font-mono text-[10px] font-bold">Feet Flat</text>
                    </svg>
                  </div>
                  <ul className="space-y-1 text-xs text-ink-secondary list-disc ps-4">
                    <li>{isAr ? 'زاوية الركبة والكوع 90°–100° مع ثبات القدمين بالكامل على الأرض' : '90°–100° knee & elbow flexion with full plantar floor contact'}</li>
                    <li>{isAr ? 'دعم الفقرات القطنية بزاوية مسند 100°–110° ومنع انضغاط المأبض' : 'Supported lumbar spine (100°–110° backrest) with 3–5 cm popliteal gap'}</li>
                    <li>{isAr ? 'مواد تصنيع ملائمة لوزن التلميذ وتصميم شامل لدمج ذوي الهمم' : 'Weight-matched EN 1729-2 materials & universal wheelchair/inclusive access'}</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* 3. EN 1729-2 Stage × Weight Manufacturing Material Matrix */}
            <section className="rounded-2xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
              <div className="px-5 py-4 border-b border-hairline bg-subtle flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-base text-ink-primary">{t.calculator.materialMatrixTitle}</h2>
                <span className="font-mono text-xs text-ergo">EN 1729-2 · Auto-Escalating</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-canvas border-b border-hairline text-ink-secondary">
                    <tr>
                      <th className="py-2.5 px-4 text-start">{t.cohorts.stage}</th>
                      <th className="py-2.5 px-3 text-end font-mono">{isAr ? 'حد P95 / الأقصى' : 'Nominal P95 / Max'}</th>
                      <th className="py-2.5 px-3 text-end font-mono">{isAr ? 'الحمل الساكن' : 'Static Load'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'قشرة المقعد' : 'Seat & Back Shell'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'سطح الطاولة' : 'Desktop Material'}</th>
                      <th className="py-2.5 px-4 text-start">{isAr ? 'هيكل الفولاذ' : 'Tubular Steel Frame'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {ALL_STAGES.map((st) => {
                      const tier = STAGE_MATERIAL_TIERS[st];
                      return (
                        <tr key={st} className="hover:bg-subtle/50">
                          <td className="py-2.5 px-4 font-semibold text-ink-primary">{t.stages[st]}</td>
                          <td className="py-2.5 px-3 text-end font-mono tabular-nums">
                            {tier.nominalP95MaxKg} / {tier.nominalAbsMaxKg} kg
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono font-bold text-ergo tabular-nums">
                            ≥ {tier.baseStaticLoadKg} kg
                          </td>
                          <td className="py-2.5 px-3 text-ink-secondary">
                            {isAr ? tier.seatShellAr : tier.seatShellEn}
                          </td>
                          <td className="py-2.5 px-3 text-ink-secondary">
                            {isAr ? tier.desktopMaterialAr : tier.desktopMaterialEn}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-cad">
                            Ø{tier.steelTubeDiaMm}×{tier.steelWallMm} mm (R{tier.edgeRadiusMm})
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 4. UNESCO / UNICEF / ADA Universal & Accessible Design Matrix */}
            <section className="rounded-2xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
              <div className="px-5 py-4 border-b border-hairline bg-subtle flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-base text-ink-primary">{t.calculator.inclusiveMatrixTitle}</h2>
                <span className="font-mono text-xs text-cad">UNESCO · UNICEF · ADA · EN 1729-2</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-canvas border-b border-hairline text-ink-secondary">
                    <tr>
                      <th className="py-2.5 px-4 text-start">{isAr ? 'فئة الاحتياج الخاص' : 'Inclusion Category'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'المتطلبات الأرغونومية والهندسية' : 'Ergonomic & Engineering Requirements'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'الأبعاد والمعايير التكيفية في قِوام' : 'Adaptive Dimensions in Qawam'}</th>
                      <th className="py-2.5 px-4 text-end">{isAr ? 'معاينة' : 'Simulate'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {[
                      {
                        profile: 'WHEELCHAIR' as SpecialNeedsProfile,
                        reqEn: 'Height-adjustable desk (hydraulic/crank), open knee clearance without lower crossbars, curved ergonomic front belly cutout.',
                        reqAr: 'طاولة قابلة لتعديل الارتفاع آلياً/ميكانيكياً، خلوص ركبة مفتوح بدون عوارض سفلية، وتجويف أمامي منحني (Cutout) لتقريب الكرسي.',
                        dimEn: 'H2: 650–850 mm · Knee width Cw ≥ 780 mm · Depth ≥ 500 mm · Under-clearance ≥ 700 mm · Tilt 0°–20°.',
                        dimAr: 'ارتفاع الطاولة: 650–850 مم · عرض خلوص الركبة Cw ≥ 780 مم · العمق ≥ 500 مم · الخلوص السفلي ≥ 700 مم · ميل 0°–20°.',
                      },
                      {
                        profile: 'MOTOR_SUPPORT' as SpecialNeedsProfile,
                        reqEn: 'Adjustable supportive armrests, bilateral lateral thoracic support, pelvic/chest belt & optional headrest, adjustable footrest, tilted desk.',
                        reqAr: 'كرسي بمساند ذراعين قابلة للتعديل، دعم جانبي للجذع، حزام تثبيت ومسند رأس (اختياري)، مسند قدمين مدمج قابل للتعديل، وسطح مائل.',
                        dimEn: 'Lateral Thoracic Pads · Armrests 180–240 mm · Hydraulic desk tilt 0°–25° · Integrated adjustable footrest.',
                        dimAr: 'دعم جانبي للجذع · مسند الذراعين 180–240 مم · ميلان هيدروليكي للسطح 0°–25° · مسند قدمين قابل لتعديل الارتفاع والزاوية.',
                      },
                      {
                        profile: 'LOW_VISION' as SpecialNeedsProfile,
                        reqEn: 'Ultra-matte anti-glare worktop with high-contrast boundary edges, integrated inclined book/tablet stand, tactile anti-slip edge lip.',
                        reqAr: 'أسطح مطفأة عالية التباين اللوني، حامل كتب/لوحي مائل مدمج ومقرب، وحواف لمسية مانعة للانزلاق (Tactile Lip).',
                        dimEn: 'High-contrast edge ≥ 30 LRV · Reading stand angle 15°–30° · 8 mm raised tactile anti-slip perimeter.',
                        dimAr: 'تباين لوني للأطراف ≥ 30 LRV · مسند قراءة بزاوية 15°–30° · حافة لمسية بارزة 8 مم مانعة للانزلاق.',
                      },
                      {
                        profile: 'ADHD' as SpecialNeedsProfile,
                        reqEn: 'Dynamic/active wobble seating glides allowing quiet micro-movement + padded footrest or elastic foot fidget resistance bands.',
                        reqAr: 'مقاعد ذات حركة ديناميكية خفيفة (Active Seating) لامتصاص الحركة دون ضوضاء + مساند قدم مبطنة أو أحزمة مقاومة للقدم (Fidget Bands).',
                        dimEn: 'Silent damped elastomeric glides + 15 mm EPDM foot resistance band across desk & chair legs.',
                        dimAr: 'قواعد جلوس ديناميكي صامتة + أحزمة مقاومة EPDM سمك 15 مم لامتصاص فرط الحركة دون تشتيت الفصل.',
                      },
                    ].map((row) => (
                      <tr key={row.profile} className="hover:bg-subtle/50">
                        <td className="py-3 px-4 font-bold text-ink-primary">{t.specialNeeds[row.profile]}</td>
                        <td className="py-3 px-3 text-ink-secondary leading-relaxed">{isAr ? row.reqAr : row.reqEn}</td>
                        <td className="py-3 px-3 font-mono text-[11px] text-cad leading-relaxed">{isAr ? row.dimAr : row.dimEn}</td>
                        <td className="py-3 px-4 text-end">
                          <button
                            type="button"
                            onClick={() => jumpToInclusiveSimulator(row.profile)}
                            className="px-2.5 py-1.5 rounded-md bg-cad-soft text-cad font-semibold hover:bg-cad hover:text-white transition-colors whitespace-nowrap"
                          >
                            {t.calculator.previewIn3d}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 5. Core Anthropometric-to-Furniture Ergonomic Rules */}
            <section className="rounded-2xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
              <div className="px-5 py-4 border-b border-hairline bg-subtle">
                <h2 className="font-bold text-base text-ink-primary">{t.calculator.rulesTableTitle}</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-canvas border-b border-hairline text-ink-secondary">
                    <tr>
                      <th className="py-2.5 px-4 text-start font-mono">Code</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'بعد الأثاث' : 'Furniture Dimension'}</th>
                      <th className="py-2.5 px-3 text-start font-mono">{isAr ? 'الصيغة الإرغونومية' : 'Ergonomic Formula'}</th>
                      <th className="py-2.5 px-4 text-start">{isAr ? 'المرجع القياسي' : 'Standard Ref'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {DEFAULT_ERGONOMIC_RULES.map((rule) => (
                      <tr key={rule.id} className="hover:bg-subtle/50">
                        <td className="py-2 px-4 font-mono font-bold text-cad">{rule.code}</td>
                        <td className="py-2 px-3 font-medium text-ink-primary">{isAr ? rule.labelAr : rule.labelEn}</td>
                        <td className="py-2 px-3 font-mono text-ergo">{rule.formulaSymbolic}</td>
                        <td className="py-2 px-4 text-ink-muted">{rule.standardRef}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
