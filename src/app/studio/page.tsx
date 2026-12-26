'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Accessibility,
  AlertTriangle,
  Box,
  CheckCircle2,
  Download,
  Eye,
  FileCode2,
  FileText,
  Layers,
  RotateCcw,
  Ruler,
  Save,
  Scale,
  Scan,
  Sliders,
  Wrench,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import {
  ALL_SPECIAL_NEEDS,
  validateAndNormalizeStudent,
  type NormalizedStudentRecord,
  type SpecialNeedsProfile,
  type Stage,
} from '@/lib/anthropometry/validation';
import {
  computeFurnitureDimensions,
  DEFAULT_ERGONOMIC_RULES,
  type AdaptiveOptions,
  type ComputedDimensionsMm,
  type ErgonomicRuleConfig,
  type FurnitureType,
  type PercentileChoice,
  type SizingMode,
} from '@/lib/ergonomics/equations';
import {
  computeEn1729Distribution,
  computeSmlTierAllocation,
  evaluateCohortMismatch,
} from '@/lib/ergonomics/accommodation';
import { computeStructuralMaterialSpec } from '@/lib/ergonomics/materials';
import type { CameraPreset } from '@/components/studio3d/ParametricCanvas';
import type { RenderMode, TimberFinish } from '@/components/studio3d/ParametricChairMesh';
import { computePostureMetrics } from '@/components/studio3d/SeatedStudentMannequin';
import { CadBlueprint2D } from '@/components/studio3d/CadBlueprint2D';
import {
  FurnitureSilhouetteIcon,
  MaterialSwatchPicker,
  ParametricScrubber,
  RadialGauge,
} from '@/components/ui/CadControls';

const ParametricCanvas = dynamic(
  () => import('@/components/studio3d/ParametricCanvas'),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center text-sm text-ink-muted bg-subtle">
        Initializing Spatial 3D CAD Engine...
      </div>
    ),
  }
);

type CockpitMode = RenderMode | 'BLUEPRINT';

interface CohortItem {
  id: string;
  name: string;
  nameAr: string | null;
  wilayaName: string;
  classroomLabel: string;
  stage: Stage;
  latestDesignId: string | null;
}

export default function StudioPage() {
  const { locale, t, theme } = useAppSettings();
  const isAr = locale === 'ar';

  const [cohorts, setCohorts] = useState<CohortItem[]>([]);
  const [selectedCohortId, setSelectedCohortId] = useState('');
  const [students, setStudents] = useState<NormalizedStudentRecord[]>([]);

  const [furnitureType, setFurnitureType] = useState<FurnitureType>('SET');
  const [sizingMode, setSizingMode] = useState<SizingMode>('SML_3TIER');
  const [activeTierView, setActiveTierView] = useState<'S' | 'M' | 'L'>('M');
  const [activeEnMarkView, setActiveEnMarkView] = useState<number | null>(null);
  const [inclusiveVariant, setInclusiveVariant] = useState<SpecialNeedsProfile>('NONE');
  const [hasErgonomicCutout, setHasErgonomicCutout] = useState(true);
  const [hasTiltableTop, setHasTiltableTop] = useState(true);
  const [hasHeadrestAndHarness, setHasHeadrestAndHarness] = useState(true);
  const [hasAdjustableFootrest, setHasAdjustableFootrest] = useState(true);
  const [hasActiveWobbleSeat, setHasActiveWobbleSeat] = useState(true);
  const [rules, setRules] = useState<ErgonomicRuleConfig[]>(DEFAULT_ERGONOMIC_RULES);
  const [showInspector, setShowInspector] = useState(false);

  const [cockpitMode, setCockpitMode] = useState<CockpitMode>('STUDIO');
  const [finish, setFinish] = useState<TimberFinish>('OAK');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('PERSPECTIVE');
  const [showDimensions, setShowDimensions] = useState(true);
  const [showMannequin, setShowMannequin] = useState(true);
  const [mannequinMode, setMannequinMode] = useState<'P5' | 'P50' | 'P95'>('P50');

  // Fine-tuning manual deltas (mm / deg)
  const [deltaSH, setDeltaSH] = useState(0);
  const [deltaSD, setDeltaSD] = useState(0);
  const [deltaDH, setDeltaDH] = useState(0);
  const [deltaBackDeg, setDeltaBackDeg] = useState(0);

  const [savedDesignId, setSavedDesignId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const urlId = new URLSearchParams(window.location.search).get('cohortId');
    fetch('/api/cohorts')
      .then((r) => r.json())
      .then((d) => {
        const list: CohortItem[] = d?.cohorts ?? [];
        setCohorts(list);
        if (urlId && list.some((c) => c.id === urlId)) {
          setSelectedCohortId(urlId);
        } else if (list[0]) {
          setSelectedCohortId(list[0].id);
        }
      });
  }, []);

  useEffect(() => {
    if (!selectedCohortId) return;
    fetch(`/api/cohorts/${selectedCohortId}`)
      .then((r) => r.json())
      .then((d) => {
        const raw = d?.cohort?.students ?? [];
        const stage = d?.cohort?.stage as Stage | undefined;
        setStudents(raw.map((s: NormalizedStudentRecord) => validateAndNormalizeStudent(s, stage)));
        setSavedDesignId(d?.cohort?.designs?.[0]?.id ?? null);
      });
  }, [selectedCohortId]);

  const adaptiveOptions: AdaptiveOptions = useMemo(
    () => ({
      hasErgonomicCutout,
      hasTiltableTop,
      hasHeadrestAndHarness,
      hasAdjustableFootrest,
      hasActiveWobbleSeat,
    }),
    [
      hasErgonomicCutout,
      hasTiltableTop,
      hasHeadrestAndHarness,
      hasAdjustableFootrest,
      hasActiveWobbleSeat,
    ]
  );

  const baseDimensions = useMemo(
    () =>
      computeFurnitureDimensions(
        students,
        furnitureType,
        rules,
        inclusiveVariant,
        inclusiveVariant !== 'NONE' ? adaptiveOptions : undefined
      ),
    [students, furnitureType, rules, inclusiveVariant, adaptiveOptions]
  );

  const smlData = useMemo(
    () => computeSmlTierAllocation(students, furnitureType, rules),
    [students, furnitureType, rules]
  );

  const en1729Data = useMemo(
    () => computeEn1729Distribution(students, furnitureType, rules),
    [students, furnitureType, rules]
  );

  const computedDimensions = useMemo(() => {
    if (sizingMode === 'SML_3TIER' && inclusiveVariant === 'NONE') {
      const found = smlData.tiers.find((x) => x.tier === activeTierView);
      return found ? found.dimensions : baseDimensions;
    }
    if (sizingMode === 'EN1729' && inclusiveVariant === 'NONE') {
      const selectedBucket =
        en1729Data.buckets.find((b) => b.markInfo.mark === activeEnMarkView) ??
        en1729Data.buckets[0];
      return selectedBucket ? selectedBucket.dimensions : baseDimensions;
    }
    return baseDimensions;
  }, [sizingMode, inclusiveVariant, smlData, activeTierView, en1729Data, activeEnMarkView, baseDimensions]);

  // Apply manual scrubber deltas in real time
  const activeDimensions: ComputedDimensionsMm = useMemo(() => {
    const sh = computedDimensions.seatHeightMm + deltaSH;
    const sd = computedDimensions.seatDepthMm + deltaSD;
    const dh = computedDimensions.deskHeightMm + deltaDH;
    const backDeg = computedDimensions.backrestAngleDeg + deltaBackDeg;
    return {
      ...computedDimensions,
      seatHeightMm: sh,
      seatDepthMm: sd,
      deskHeightMm: dh,
      seatDeskDiffMm: dh - sh,
      backrestAngleDeg: backDeg,
    };
  }, [computedDimensions, deltaSH, deltaSD, deltaDH, deltaBackDeg]);

  const mismatch = useMemo(
    () => evaluateCohortMismatch(students, activeDimensions),
    [students, activeDimensions]
  );

  const hasManualOverride = deltaSH !== 0 || deltaSD !== 0 || deltaDH !== 0 || deltaBackDeg !== 0;

  const effectiveAccommodation =
    sizingMode === 'SML_3TIER' && !hasManualOverride
      ? smlData.combinedAccommodationRate
      : sizingMode === 'EN1729' && !hasManualOverride
      ? en1729Data.combinedAccommodationRate
      : sizingMode === 'ADJUSTABLE'
      ? mismatch.adjustableAccommodationRate
      : mismatch.accommodationRate;

  const activeCohort = cohorts.find((c) => c.id === selectedCohortId);
  const materialSpec = useMemo(
    () =>
      computeStructuralMaterialSpec(
        students,
        activeCohort?.stage ?? 'PRIMARY',
        inclusiveVariant,
        activeDimensions
      ),
    [students, activeCohort?.stage, inclusiveVariant, activeDimensions]
  );

  const mannequinStudent = useMemo(() => {
    if (students.length === 0) {
      return validateAndNormalizeStudent({
        studentCode: 'REF-P50',
        age: 10,
        sex: 'F',
        stature: 136,
        sittingHeight: 71,
        poplitealHeight: 35,
        buttockPoplitealLen: 37,
        sittingElbowHeight: 19.5,
        hipBreadthSit: 27,
        thighThickness: 11.5,
        kneeHeightSit: 43,
      });
    }
    const sorted = [...students].sort((a, b) => a.stature - b.stature);
    const idx =
      mannequinMode === 'P5'
        ? Math.floor(sorted.length * 0.05)
        : mannequinMode === 'P95'
        ? Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))
        : Math.floor(sorted.length * 0.5);
    return sorted[idx];
  }, [students, mannequinMode]);

  const posture = useMemo(
    () => computePostureMetrics(mannequinStudent, activeDimensions),
    [mannequinStudent, activeDimensions]
  );

  function updateRule(id: string, patch: Partial<ErgonomicRuleConfig>) {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function resetScrubbers() {
    setDeltaSH(0);
    setDeltaSD(0);
    setDeltaDH(0);
    setDeltaBackDeg(0);
  }

  async function saveDesign() {
    if (!selectedCohortId) return;
    setSaving(true);
    try {
      const cohort = cohorts.find((c) => c.id === selectedCohortId);
      const res = await fetch('/api/designs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cohortId: selectedCohortId,
          title: `${cohort?.wilayaName ?? 'Cohort'} ${cohort?.classroomLabel ?? ''} — ${furnitureType}`,
          furnitureType,
          sizingMode,
          inclusiveVariant,
          adaptiveOptions: inclusiveVariant !== 'NONE' ? adaptiveOptions : undefined,
          rules,
        }),
      });
      const data = await res.json();
      if (data?.design?.id) {
        setSavedDesignId(data.design.id);
      }
    } finally {
      setSaving(false);
    }
  }

  const tierAccentHex =
    sizingMode === 'SML_3TIER'
      ? activeTierView === 'S'
        ? '#0E7C5F'
        : activeTierView === 'M'
        ? '#1B3BF5'
        : '#C93B14'
      : sizingMode === 'EN1729'
      ? (en1729Data.buckets.find((b) => b.markInfo.mark === activeEnMarkView) ?? en1729Data.buckets[0])?.markInfo.colorHex ?? '#1B3BF5'
      : '#1B3BF5';

  const modeTabs: { id: CockpitMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'STUDIO', label: t.studio.renderModes.STUDIO, icon: Box },
    { id: 'XRAY', label: t.studio.renderModes.XRAY, icon: Scan },
    { id: 'WIREFRAME', label: t.studio.renderModes.WIREFRAME, icon: Layers },
    { id: 'BLUEPRINT', label: t.studio.renderModes.BLUEPRINT, icon: FileCode2 },
  ];

  return (
    <AppShell fullBleed>
      <div className="min-h-screen xl:h-screen w-full flex flex-col p-3 gap-3 overflow-x-hidden xl:overflow-hidden bg-canvas">
        {/* Top Command Bar (non-overlapping across all desktop/laptop widths) */}
        <div className="shrink-0 z-20">
          <div className="hud-panel rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-ink-primary">
                {t.studio.title}
              </h1>
              <select
                value={selectedCohortId}
                onChange={(e) => setSelectedCohortId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-subtle text-xs font-medium text-ink-primary"
              >
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr && c.nameAr ? c.nameAr : c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 4-Mode View Switcher */}
            <div className="inline-flex rounded-xl bg-subtle p-1 gap-1">
              {modeTabs.map((tab) => {
                const Icon = tab.icon;
                const active = cockpitMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCockpitMode(tab.id)}
                    className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      active ? 'text-white' : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="studio-mode-pill"
                        transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
                        className="absolute inset-0 rounded-lg bg-cad"
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={saveDesign}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ergo text-white text-xs font-medium active:scale-[0.98]"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? t.common.loading : t.studio.saveDesign}</span>
              </button>
              {savedDesignId && (
                <>
                  <a
                    href={`/api/designs/${savedDesignId}/dxf`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cad text-white text-xs font-medium"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.studio.exportDxf}</span>
                  </a>
                  <Link
                    href={`/reports/${savedDesignId}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-subtle text-xs font-medium text-ink-primary hover:bg-canvas"
                  >
                    <FileText className="w-3.5 h-3.5 text-timber" />
                    <span>{t.studio.openReport}</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 3-Column Spatial CAD Cockpit: Start Dock | Full-Height Center 3D/2D Stage | End Dock */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)_272px] gap-3">
          {/* Start-Side Instrument Dock */}
          <aside className="order-2 lg:order-1 min-h-0">
            <div className="hud-panel rounded-2xl p-4 space-y-4 lg:h-full overflow-y-auto">
            {/* 1. Visual Furniture Silhouette Picker */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-ink-primary">{t.studio.furnitureType}</div>
              <div className="grid grid-cols-5 gap-1.5">
                {(['CHAIR', 'TABLE', 'SET', 'SINGLE_DESK', 'DOUBLE_DESK'] as FurnitureType[]).map((ft) => {
                  const active = furnitureType === ft;
                  return (
                    <button
                      key={ft}
                      type="button"
                      onClick={() => setFurnitureType(ft)}
                      title={t.studio.types[ft]}
                      className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors active:scale-[0.97] ${
                        active
                          ? 'bg-ergo-soft text-ergo ring-1 ring-ergo'
                          : 'bg-subtle text-ink-secondary hover:text-ink-primary'
                      }`}
                    >
                      <FurnitureSilhouetteIcon type={ft} active={active} />
                    </button>
                  );
                })}
              </div>
              <div className="text-xs font-medium text-cad">{t.studio.types[furnitureType]}</div>
            </div>

            {/* 2. Sizing Strategy + S / M / L Tiers */}
            <div className="space-y-2 pt-3 border-t border-hairline">
              <div className="text-xs font-semibold text-ink-primary">{t.studio.sizingMode}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['SML_3TIER', 'ADJUSTABLE', 'CUSTOM', 'EN1729'] as SizingMode[]).map((sm) => (
                  <button
                    key={sm}
                    type="button"
                    onClick={() => setSizingMode(sm)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-start transition-colors ${
                      sizingMode === sm
                        ? 'bg-ergo text-white'
                        : 'bg-subtle text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {t.studio.sizingModes[sm]}
                  </button>
                ))}
              </div>

              {sizingMode === 'SML_3TIER' && inclusiveVariant === 'NONE' && (
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {smlData.tiers.map((tier) => (
                    <button
                      key={tier.tier}
                      type="button"
                      onClick={() => setActiveTierView(tier.tier)}
                      className={`p-2 rounded-lg text-start transition-colors ${
                        activeTierView === tier.tier
                          ? 'bg-ergo-soft ring-1 ring-ergo'
                          : 'bg-subtle hover:bg-subtle/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="font-mono text-xs font-bold px-1.5 py-0.5 rounded text-white"
                          style={{ backgroundColor: tier.colorHex }}
                        >
                          {tier.tier}
                        </span>
                        <span className="font-mono text-xs text-ink-secondary tabular-nums">
                          {tier.studentCount}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-ink-muted mt-1 tabular-nums">
                        {tier.dimensions.seatHeightMm}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {sizingMode === 'EN1729' && inclusiveVariant === 'NONE' && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {en1729Data.buckets.map((b) => {
                      const isSel =
                        (activeEnMarkView ?? en1729Data.buckets[0]?.markInfo.mark) === b.markInfo.mark;
                      return (
                        <button
                          key={b.markInfo.mark}
                          type="button"
                          onClick={() => setActiveEnMarkView(b.markInfo.mark)}
                          className={`px-2 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 transition-colors ${
                            isSel ? 'bg-ergo-soft ring-1 ring-ergo font-bold' : 'bg-subtle hover:bg-subtle/80'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: b.markInfo.colorHex }}
                          />
                          <span>#{b.markInfo.mark}</span>
                          <span className="text-ink-muted">({b.studentCount})</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-ink-secondary leading-snug">
                    {isAr ? en1729Data.procurementSummaryAr : en1729Data.procurementSummaryEn}
                  </p>
                </div>
              )}
            </div>

            {/* 3. Special-Needs Profile Pills + Adaptive Hardware Toggles */}
            <div className="space-y-2 pt-3 border-t border-hairline">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-ink-primary">{t.studio.inclusiveVariant}</span>
                {en1729Data.inclusiveStudentsCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cad-soft text-cad text-[10px] font-mono font-semibold">
                    <Accessibility className="w-3 h-3" />
                    {en1729Data.inclusiveStudentsCount}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_SPECIAL_NEEDS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setInclusiveVariant(sp)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      inclusiveVariant === sp
                        ? 'bg-cad text-white'
                        : 'bg-subtle text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {sp === 'NONE'
                      ? isAr ? 'قياسي' : 'Standard'
                      : sp === 'WHEELCHAIR'
                      ? isAr ? 'كرسي متحرك ADA' : 'Wheelchair'
                      : sp === 'MOTOR_SUPPORT'
                      ? isAr ? 'دعم حركي' : 'Motor Support'
                      : sp === 'ADHD'
                      ? 'ADHD/ASD'
                      : sp === 'LUMBAR'
                      ? isAr ? 'قطني 110°' : 'Lumbar 110°'
                      : isAr ? 'بصر WCAG' : 'Low-Vision'}
                  </button>
                ))}
              </div>

              {inclusiveVariant === 'WHEELCHAIR' && (
                <div className="space-y-1 pt-1 text-[11px]">
                  <label className="flex items-center justify-between px-2 py-1 rounded bg-subtle cursor-pointer">
                    <span>{t.calculator.ergonomicCutout}</span>
                    <input
                      type="checkbox"
                      checked={hasErgonomicCutout}
                      onChange={(e) => setHasErgonomicCutout(e.target.checked)}
                      className="accent-[var(--accent-brand)]"
                    />
                  </label>
                  <label className="flex items-center justify-between px-2 py-1 rounded bg-subtle cursor-pointer">
                    <span>{t.calculator.tiltableSurface}</span>
                    <input
                      type="checkbox"
                      checked={hasTiltableTop}
                      onChange={(e) => setHasTiltableTop(e.target.checked)}
                      className="accent-[var(--accent-brand)]"
                    />
                  </label>
                </div>
              )}

              {inclusiveVariant === 'MOTOR_SUPPORT' && (
                <div className="space-y-1 pt-1 text-[11px]">
                  <label className="flex items-center justify-between px-2 py-1 rounded bg-subtle cursor-pointer">
                    <span>{t.calculator.headrestHarness}</span>
                    <input
                      type="checkbox"
                      checked={hasHeadrestAndHarness}
                      onChange={(e) => setHasHeadrestAndHarness(e.target.checked)}
                      className="accent-[var(--accent-brand)]"
                    />
                  </label>
                  <label className="flex items-center justify-between px-2 py-1 rounded bg-subtle cursor-pointer">
                    <span>{t.calculator.adjustableFootrest}</span>
                    <input
                      type="checkbox"
                      checked={hasAdjustableFootrest}
                      onChange={(e) => setHasAdjustableFootrest(e.target.checked)}
                      className="accent-[var(--accent-brand)]"
                    />
                  </label>
                </div>
              )}

              {inclusiveVariant === 'ADHD' && (
                <label className="flex items-center justify-between px-2 py-1 rounded bg-subtle cursor-pointer text-[11px]">
                  <span>{t.calculator.activeWobbleSeat}</span>
                  <input
                    type="checkbox"
                    checked={hasActiveWobbleSeat}
                    onChange={(e) => setHasActiveWobbleSeat(e.target.checked)}
                    className="accent-[var(--accent-brand)]"
                  />
                </label>
              )}
            </div>

            {/* 4. Material Swatches */}
            <div className="space-y-2 pt-3 border-t border-hairline">
              <div className="text-xs font-semibold text-ink-primary">{t.studio.timberFinish}</div>
              <MaterialSwatchPicker value={finish} onChange={setFinish} locale={locale} />
            </div>

            {/* 5. Live 60fps Parametric Fine-Tuning Scrubbers */}
            <div className="space-y-3 pt-3 border-t border-hairline">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-primary">{t.studio.liveScrubbers}</span>
                {hasManualOverride && (
                  <button
                    type="button"
                    onClick={resetScrubbers}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cad hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t.studio.snapToIso}</span>
                  </button>
                )}
              </div>

              <ParametricScrubber
                label={`SH · ${isAr ? 'المقعد' : 'Seat Height'}`}
                value={activeDimensions.seatHeightMm}
                baseValue={computedDimensions.seatHeightMm}
                min={Math.max(220, computedDimensions.seatHeightMm - 60)}
                max={computedDimensions.seatHeightMm + 60}
                onChange={(v) => setDeltaSH(v - computedDimensions.seatHeightMm)}
              />
              <ParametricScrubber
                label={`SD · ${isAr ? 'عمق المقعد' : 'Seat Depth'}`}
                value={activeDimensions.seatDepthMm}
                baseValue={computedDimensions.seatDepthMm}
                min={Math.max(220, computedDimensions.seatDepthMm - 50)}
                max={computedDimensions.seatDepthMm + 50}
                onChange={(v) => setDeltaSD(v - computedDimensions.seatDepthMm)}
              />
              <ParametricScrubber
                label={`DH · ${isAr ? 'الطاولة' : 'Desk Height'}`}
                value={activeDimensions.deskHeightMm}
                baseValue={computedDimensions.deskHeightMm}
                min={Math.max(420, computedDimensions.deskHeightMm - 70)}
                max={computedDimensions.deskHeightMm + 70}
                onChange={(v) => setDeltaDH(v - computedDimensions.deskHeightMm)}
              />
              <ParametricScrubber
                label={`α · ${isAr ? 'ميل الظهر' : 'Backrest'}`}
                value={activeDimensions.backrestAngleDeg}
                baseValue={computedDimensions.backrestAngleDeg}
                min={92}
                max={114}
                unit="°"
                onChange={(v) => setDeltaBackDeg(v - computedDimensions.backrestAngleDeg)}
              />
            </div>
            </div>
          </aside>

          {/* Center Full-Stage 3D / 2D Blueprint Viewport + Floating Camera Pill */}
          <section className="order-1 lg:order-2 relative min-h-[460px] lg:h-full rounded-2xl overflow-hidden border border-hairline shadow-[var(--shadow-card)]">
            {cockpitMode === 'BLUEPRINT' ? (
              <CadBlueprint2D
                dimensions={activeDimensions}
                furnitureType={furnitureType}
                title={`${activeCohort?.wilayaName ?? 'Cohort'} — ${t.studio.types[furnitureType]}`}
                cohortLabel={`${activeCohort?.classroomLabel ?? ''} (N=${students.length})`}
                locale={locale}
                materialSpec={materialSpec}
              />
            ) : (
              <ParametricCanvas
                dimensions={activeDimensions}
                furnitureType={furnitureType}
                finish={inclusiveVariant === 'LOW_VISION' ? 'WCAG_MATTE' : finish}
                renderMode={cockpitMode}
                cameraPreset={cameraPreset}
                showDimensions={showDimensions}
                showMannequin={showMannequin}
                mannequinStudent={mannequinStudent}
                tierAccentHex={tierAccentHex}
                darkStage={theme === 'dark'}
                steelTubeDiaMm={materialSpec.steelTubeDiaMm}
              />
            )}

            {cockpitMode !== 'BLUEPRINT' && (
              <div className="hidden sm:flex absolute bottom-3 left-1/2 -translate-x-1/2 z-20">
                <div className="hud-panel rounded-full px-3 py-1.5 flex items-center gap-1.5 text-xs whitespace-nowrap">
                  {(
                    [
                      ['PERSPECTIVE', t.studio.camPerspective],
                      ['SIDE', t.studio.camSide],
                      ['FRONT', t.studio.camFront],
                      ['TOP', t.studio.camTop],
                    ] as [CameraPreset, string][]
                  ).map(([preset, lbl]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCameraPreset(preset)}
                      className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
                        cameraPreset === preset
                          ? 'bg-cad text-white'
                          : 'text-ink-secondary hover:text-ink-primary'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                  <span className="h-4 w-px bg-hairline" />
                  <button
                    type="button"
                    onClick={() => setShowDimensions((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium ${
                      showDimensions ? 'bg-ergo-soft text-ergo' : 'text-ink-secondary'
                    }`}
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>{t.studio.showDimensions}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMannequin((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium ${
                      showMannequin ? 'bg-ergo-soft text-ergo' : 'text-ink-secondary'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t.studio.showMannequin}</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* End-Side Telemetry & Biomechanics Dock */}
          <aside className="order-3 min-h-0">
            <div className="hud-panel rounded-2xl p-4 space-y-4 lg:h-full overflow-y-auto">
            {/* Radial Accommodation Gauge */}
            <div className="flex items-center gap-3.5">
              <RadialGauge
                value={effectiveAccommodation}
                label={isAr ? 'ملاءمة' : 'Fit'}
                color={effectiveAccommodation >= 85 ? 'var(--accent-ergo)' : 'var(--accent-warn)'}
              />
              <div className="space-y-1 min-w-0">
                <div className="text-sm font-bold text-ink-primary">{t.studio.accommodationTitle}</div>
                <div className="text-xs font-mono text-ink-secondary tabular-nums">
                  {mismatch.accommodatedCount}/{mismatch.totalStudents} {t.common.students}
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-mono text-cad">
                  {effectiveAccommodation >= 85 ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-ergo" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-warn" />
                  )}
                  <span>±50mm: {mismatch.adjustableAccommodationRate}%</span>
                </div>
              </div>
            </div>

            {/* Simulated Student & Posture Angles */}
            <div className="space-y-2.5 pt-3 border-t border-hairline">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-primary">{t.studio.mannequinTitle}</span>
                <span className="text-xs font-mono text-ink-muted">{mannequinStudent.studentCode}</span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(['P5', 'P50', 'P95'] as const).map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setMannequinMode(pm)}
                    className={`py-1.5 rounded-lg font-mono text-xs font-medium transition-colors ${
                      mannequinMode === pm
                        ? 'bg-ergo text-white'
                        : 'bg-subtle text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="text-ink-secondary">{t.studio.kneeAngle}</span>
                  <span className={posture.footContactOk ? 'text-ergo font-semibold' : 'text-danger font-semibold'}>
                    {posture.kneeAngleDeg}° · {posture.footContactOk ? t.studio.footFlat : t.studio.footDangling}
                  </span>
                </div>
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="text-ink-secondary">{t.studio.elbowAngle}</span>
                  <span className="text-ink-primary font-semibold">{posture.elbowAngleDeg}°</span>
                </div>
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="text-ink-secondary">{t.studio.thighClearance}</span>
                  <span className={posture.thighClearanceOk ? 'text-ergo font-semibold' : 'text-danger font-semibold'}>
                    {posture.thighClearanceMm} mm ({posture.thighClearanceOk ? 'OK' : 'Tight'})
                  </span>
                </div>
              </div>
            </div>

            {/* 12 Computed ISO Dimensions & Rule Inspector Drawer Trigger */}
            <div className="space-y-2.5 pt-3 border-t border-hairline">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-primary">
                  {isAr ? 'مخرجات ISO 5970 (مم)' : 'ISO 5970 Outputs (mm)'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowInspector(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-cad hover:underline"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>{t.studio.ruleInspector}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-xs font-mono tabular-nums">
                {[
                  ['SH', `${activeDimensions.seatHeightMm}`],
                  ['SD', `${activeDimensions.seatDepthMm}`],
                  ['SW', `${activeDimensions.seatWidthMm}`],
                  ['BH', `${activeDimensions.backrestHeightMm}`],
                  ['DH', `${activeDimensions.deskHeightMm}`],
                  ['UTC', `${activeDimensions.underDeskThighClearMm}`],
                  ['DW', `${activeDimensions.deskWidthMm}`],
                  ['DD', `${activeDimensions.deskDepthMm}`],
                ].map(([code, val]) => (
                  <div
                    key={code}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-subtle"
                  >
                    <span className="text-cad font-semibold">{code}</span>
                    <span className="text-ink-primary font-semibold">{val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Cohort Weight & EN 1729-2 Material Engineering Card */}
            <div className="space-y-2 pt-3 border-t border-hairline text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-ink-primary flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-timber" />
                  <span>{t.studio.weightMaterialTitle}</span>
                </span>
                <span className="font-mono font-bold text-cad tabular-nums whitespace-nowrap shrink-0">
                  {materialSpec.designStaticLoadKg} kg
                </span>
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] bg-subtle px-2.5 py-1.5 rounded-md tabular-nums">
                <span className="text-ink-secondary flex items-center gap-1">
                  <Scale className="w-3 h-3 text-ergo" />
                  P95 {materialSpec.p95WeightKg}kg
                </span>
                <span className="text-ink-primary font-semibold">
                  Ø{materialSpec.steelTubeDiaMm}×{materialSpec.steelWallMm}mm
                </span>
              </div>
              <div className="text-[11px] font-medium text-ergo leading-snug">
                {isAr ? materialSpec.en1729LoadClassAr : materialSpec.en1729LoadClass}
              </div>
              {materialSpec.weightEscalated && (
                <div className="p-2 rounded-md bg-warn-soft text-warn text-[11px] leading-snug">
                  {t.studio.weightEscalated}
                </div>
              )}
              <div className="text-[11px] text-ink-secondary leading-snug">
                {isAr ? materialSpec.seatShellAr : materialSpec.seatShellEn}
              </div>
            </div>
            </div>
          </aside>
        </div>

        {/* Slide-Over 12-Equation Rule Inspector Drawer */}
        <AnimatePresence>
          {showInspector && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/45 flex justify-end"
              onClick={() => setShowInspector(false)}
            >
              <motion.div
                initial={{ x: isAr ? '-100%' : '100%' }}
                animate={{ x: 0 }}
                exit={{ x: isAr ? '-100%' : '100%' }}
                transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl h-full bg-surface border-s border-hairline shadow-2xl flex flex-col"
              >
                <div className="px-5 py-4 border-b border-hairline flex items-center justify-between bg-subtle">
                  <div>
                    <h2 className="font-bold text-base text-ink-primary">{t.studio.ruleInspector}</h2>
                    <p className="text-xs text-ink-secondary">
                      {isAr
                        ? 'عدّل المئين أو المعامل أو الإزاحة (مم) لمعايرة المعادلات الـ 12 مباشرة.'
                        : 'Tune target percentiles, multipliers, and mm allowances across all 12 ISO/EN rules.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRules(DEFAULT_ERGONOMIC_RULES)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface text-xs font-medium"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.common.reset}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowInspector(false)}
                      className="p-1.5 rounded-lg bg-surface"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                  <table className="w-full text-xs text-start">
                    <thead className="border-b border-hairline bg-canvas text-ink-secondary">
                      <tr>
                        <th className="py-2 px-2 text-start font-mono">Code</th>
                        <th className="py-2 px-2 text-start">{isAr ? 'القاعدة' : 'Rule'}</th>
                        <th className="py-2 px-2 text-start font-mono">{isAr ? 'المعادلة' : 'Formula'}</th>
                        <th className="py-2 px-2 text-start">{isAr ? 'المئين' : 'Pct'}</th>
                        <th className="py-2 px-2 text-end">{isAr ? 'المعامل' : 'Coeff'}</th>
                        <th className="py-2 px-2 text-end">{isAr ? 'الإزاحة' : 'Offset'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {rules.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 px-2 font-mono font-semibold text-cad">{r.code}</td>
                          <td className="py-2.5 px-2 font-medium">{isAr ? r.labelAr : r.labelEn}</td>
                          <td className="py-2.5 px-2 font-mono text-ink-secondary">{r.formulaSymbolic}</td>
                          <td className="py-2.5 px-2">
                            <select
                              disabled={r.sourceVariable === 'fixed'}
                              value={r.targetPercentile}
                              onChange={(e) =>
                                updateRule(r.id, { targetPercentile: e.target.value as PercentileChoice })
                              }
                              className="px-2 py-1 rounded bg-subtle font-mono text-xs"
                            >
                              {(['p5', 'p10', 'p25', 'p50', 'p75', 'p90', 'p95'] as PercentileChoice[]).map((p) => (
                                <option key={p} value={p}>{p.toUpperCase()}</option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-2 text-end">
                            <input
                              type="number"
                              step="0.01"
                              value={r.multiplier}
                              onChange={(e) => updateRule(r.id, { multiplier: Number(e.target.value) })}
                              className="w-16 px-2 py-1 rounded bg-subtle font-mono text-end tabular-nums"
                            />
                          </td>
                          <td className="py-2.5 px-2 text-end">
                            <input
                              type="number"
                              step="1"
                              value={r.offsetMm}
                              onChange={(e) => updateRule(r.id, { offsetMm: Number(e.target.value) })}
                              className="w-16 px-2 py-1 rounded bg-subtle font-mono text-end tabular-nums"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppShell>
  );
}
