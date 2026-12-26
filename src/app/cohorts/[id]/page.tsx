'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Box,
  Camera,
  CheckCircle2,
  Download,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import {
  CameraMeasureModal,
  type CameraEstimatedMeasurements,
} from '@/components/cohorts/CameraMeasureModal';
import { AnatomicalBodyMap } from '@/components/cohorts/AnatomicalBodyMap';
import {
  ALL_SPECIAL_NEEDS,
  estimateExpectedWeightKg,
  type AnthropometricKey,
  type SpecialNeedsProfile,
  type Stage,
} from '@/lib/anthropometry/validation';

interface StudentRow {
  id: string;
  studentCode: string;
  age: number;
  sex: 'M' | 'F';
  specialNeedsProfile: SpecialNeedsProfile;
  captureMethod: string;
  stature: number;
  sittingHeight: number;
  poplitealHeight: number;
  buttockPoplitealLen: number;
  sittingElbowHeight: number;
  hipBreadthSit: number;
  thighThickness: number;
  kneeHeightSit: number;
  weightKg: number | null;
  sittingShoulderHeight: number | null;
  buttockKneeLength: number | null;
  hasOutlierWarning: boolean;
  outlierNotes: string | null;
}

interface CohortDetail {
  id: string;
  name: string;
  nameAr: string | null;
  wilayaCode: string;
  wilayaName: string;
  schoolName: string;
  stage: Stage;
  classroomLabel: string;
  students: StudentRow[];
}

export default function CohortDetailPage({ params }: { params: { id: string } }) {
  const { locale, t } = useAppSettings();
  const isAr = locale === 'ar';

  const [cohort, setCohort] = useState<CohortDetail | null>(null);
  const [entryMode, setEntryMode] = useState<'ESSENTIAL' | 'FULL'>('ESSENTIAL');
  const [activeField, setActiveField] = useState<AnthropometricKey>('poplitealHeight');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const [form, setForm] = useState({
    studentCode: '',
    age: '10',
    sex: 'F',
    specialNeedsProfile: 'NONE',
    captureMethod: 'MANUAL',
    stature: '136.5',
    sittingHeight: '71.4',
    poplitealHeight: '35.2',
    buttockPoplitealLen: '37.1',
    sittingElbowHeight: '19.5',
    hipBreadthSit: '27.4',
    thighThickness: '11.8',
    kneeHeightSit: '43.1',
    weightKg: '31.3',
    trunkLength: '',
    thighLength: '',
    lowerLegLength: '',
    upperArmLength: '',
    forearmLength: '',
    shoulderBreadth: '',
    elbowToElbowBreadth: '',
    sittingShoulderHeight: '',
    buttockKneeLength: '',
    wheelchairSeatHeight: '48',
    wheelchairArmrestHeight: '68',
    wheelchairWidth: '65',
    forwardReach: '42',
  });

  const loadCohort = useCallback(async () => {
    const res = await fetch(`/api/cohorts/${params.id}`);
    const data = await res.json();
    if (data?.cohort) setCohort(data.cohort);
  }, [params.id]);

  useEffect(() => {
    loadCohort();
  }, [loadCohort]);

  function applyCameraEstimate(est: CameraEstimatedMeasurements) {
    const estW = estimateExpectedWeightKg(est.stature, cohort?.stage ?? 'PRIMARY');
    setForm((prev) => ({
      ...prev,
      stature: String(est.stature),
      weightKg: String(estW),
      poplitealHeight: String(est.poplitealHeight),
      sittingHeight: String(est.sittingHeight),
      buttockPoplitealLen: String(est.buttockPoplitealLen),
      sittingElbowHeight: String(est.sittingElbowHeight),
      hipBreadthSit: String(est.hipBreadthSit),
      thighThickness: String(est.thighThickness),
      kneeHeightSit: String(est.kneeHeightSit),
      captureMethod: 'CAMERA',
    }));
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    const numOrNull = (val: string) => (val.trim() ? Number(val) : null);
    const isAdaptiveProfile =
      form.specialNeedsProfile === 'WHEELCHAIR' || form.specialNeedsProfile === 'MOTOR_SUPPORT';
    const res = await fetch(`/api/cohorts/${params.id}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentCode: form.studentCode || `STD-${(cohort?.students.length ?? 0) + 1}`,
        age: Number(form.age),
        sex: form.sex,
        specialNeedsProfile: form.specialNeedsProfile,
        captureMethod: form.captureMethod,
        stature: Number(form.stature),
        weightKg: numOrNull(form.weightKg),
        sittingHeight: Number(form.sittingHeight),
        poplitealHeight: Number(form.poplitealHeight),
        buttockPoplitealLen: Number(form.buttockPoplitealLen),
        sittingElbowHeight: Number(form.sittingElbowHeight),
        hipBreadthSit: Number(form.hipBreadthSit),
        thighThickness: Number(form.thighThickness),
        kneeHeightSit: Number(form.kneeHeightSit),
        trunkLength: numOrNull(form.trunkLength),
        thighLength: numOrNull(form.thighLength),
        lowerLegLength: numOrNull(form.lowerLegLength),
        upperArmLength: numOrNull(form.upperArmLength),
        forearmLength: numOrNull(form.forearmLength),
        shoulderBreadth: numOrNull(form.shoulderBreadth),
        elbowToElbowBreadth: numOrNull(form.elbowToElbowBreadth),
        sittingShoulderHeight: numOrNull(form.sittingShoulderHeight),
        buttockKneeLength: numOrNull(form.buttockKneeLength),
        wheelchairSeatHeight: isAdaptiveProfile ? numOrNull(form.wheelchairSeatHeight) : null,
        wheelchairArmrestHeight: isAdaptiveProfile ? numOrNull(form.wheelchairArmrestHeight) : null,
        wheelchairWidth: isAdaptiveProfile ? numOrNull(form.wheelchairWidth) : null,
        forwardReach: isAdaptiveProfile ? numOrNull(form.forwardReach) : null,
      }),
    });

    if (res.ok) {
      setForm((prev) => ({ ...prev, studentCode: '', captureMethod: 'MANUAL' }));
      loadCohort();
    }
  }

  async function handleExcelUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    setImportStatus(t.common.loading);
    const res = await fetch(`/api/cohorts/${params.id}/import`, {
      method: 'POST',
      body: fd,
    });
    const data = await res.json();
    if (res.ok) {
      setImportStatus(
        isAr
          ? `تم استيراد ${data.importedCount} تلميذاً (${data.outlierCount} تنبيه)`
          : `Imported ${data.importedCount} students (${data.outlierCount} outlier flags)`
      );
      loadCohort();
    } else {
      setImportStatus(data?.error || 'Import failed');
    }
  }

  async function deleteStudent(studentId: string) {
    await fetch(`/api/cohorts/${params.id}/students?studentId=${studentId}`, {
      method: 'DELETE',
    });
    loadCohort();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-hairline">
          <div className="space-y-1">
            <Link
              href="/cohorts"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{t.nav.cohorts}</span>
            </Link>
            <h1 className="text-2xl font-bold text-ink-primary">
              {cohort ? (isAr && cohort.nameAr ? cohort.nameAr : cohort.name) : t.common.loading}
            </h1>
            {cohort && (
              <p className="text-xs font-mono text-ink-secondary">
                {cohort.wilayaCode} · {cohort.wilayaName} · {cohort.schoolName} · {cohort.students.length} {t.common.students}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/cohorts/${params.id}/import`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-hairline bg-surface text-xs font-medium hover:bg-subtle"
            >
              <Download className="w-3.5 h-3.5 text-cad" />
              <span>{t.cohorts.downloadTemplate}</span>
            </a>

            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-hairline bg-surface text-xs font-medium cursor-pointer hover:bg-subtle">
              <Upload className="w-3.5 h-3.5 text-ergo" />
              <span>{t.cohorts.uploadExcel}</span>
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelUpload} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cad text-white text-xs font-medium active:scale-[0.98]"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{t.cohorts.cameraAssistant}</span>
            </button>

            <Link
              href={`/analytics?cohortId=${params.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-hairline bg-surface text-xs font-medium hover:bg-subtle"
            >
              <BarChart3 className="w-3.5 h-3.5 text-cad" />
              <span>{t.nav.analytics}</span>
            </Link>

            <Link
              href={`/studio?cohortId=${params.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-ergo text-white text-xs font-medium"
            >
              <Box className="w-3.5 h-3.5" />
              <span>{t.nav.studio}</span>
            </Link>
          </div>
        </div>

        {importStatus && (
          <div className="px-4 py-2.5 rounded-lg bg-ergo-soft text-ergo text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{importStatus}</span>
          </div>
        )}

        {/* Interactive Anatomical Body Map + Dual-Mode Capture Form */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-5 rounded-xl border border-hairline bg-surface p-5 space-y-3 shadow-[var(--shadow-card)]">
            <h2 className="font-semibold text-base text-ink-primary">{t.cohorts.bodyMapTitle}</h2>
            <AnatomicalBodyMap
              activeField={activeField}
              onSelectField={setActiveField}
              values={form}
              locale={locale}
            />
          </div>

          <form
            onSubmit={handleAddStudent}
            className="xl:col-span-7 rounded-xl border border-hairline bg-surface p-5 space-y-4 shadow-[var(--shadow-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-base text-ink-primary">{t.cohorts.addStudent}</h2>
              <div className="inline-flex rounded-lg bg-subtle p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setEntryMode('ESSENTIAL')}
                  className={`px-3 py-1 rounded-md font-medium ${
                    entryMode === 'ESSENTIAL' ? 'bg-surface text-ink-primary shadow-sm' : 'text-ink-secondary'
                  }`}
                >
                  {t.cohorts.essentialMode}
                </button>
                <button
                  type="button"
                  onClick={() => setEntryMode('FULL')}
                  className={`px-3 py-1 rounded-md font-medium ${
                    entryMode === 'FULL' ? 'bg-surface text-ink-primary shadow-sm' : 'text-ink-secondary'
                  }`}
                >
                  {t.cohorts.fullMode}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">{t.cohorts.studentCode}</label>
                <input
                  value={form.studentCode}
                  onChange={(e) => setForm({ ...form, studentCode: e.target.value })}
                  placeholder={`STD-${(cohort?.students.length ?? 0) + 1}`}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">{t.cohorts.age}</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas text-xs font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">{t.cohorts.sex}</label>
                <select
                  value={form.sex}
                  onChange={(e) => setForm({ ...form, sex: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas text-xs"
                >
                  <option value="F">{t.common.female}</option>
                  <option value="M">{t.common.male}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">{t.cohorts.specialNeeds}</label>
                <select
                  value={form.specialNeedsProfile}
                  onChange={(e) => setForm({ ...form, specialNeedsProfile: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas text-xs"
                >
                  {ALL_SPECIAL_NEEDS.map((sp) => (
                    <option key={sp} value={sp}>{t.specialNeeds[sp]}</option>
                  ))}
                </select>
              </div>

              {(
                [
                  ['stature', t.measurements.stature],
                  ['weightKg', t.measurements.weightKg],
                  ['sittingHeight', t.measurements.sittingHeight],
                  ['poplitealHeight', t.measurements.poplitealHeight],
                  ['buttockPoplitealLen', t.measurements.buttockPoplitealLen],
                  ['sittingElbowHeight', t.measurements.sittingElbowHeight],
                  ['hipBreadthSit', t.measurements.hipBreadthSit],
                  ['thighThickness', t.measurements.thighThickness],
                  ['kneeHeightSit', t.measurements.kneeHeightSit],
                ] as const
              ).map(([field, label]) => {
                const isActive = activeField === field;
                return (
                  <div key={field}>
                    <label
                      className={`block text-xs font-medium mb-1 truncate ${
                        isActive
                          ? 'text-ergo font-semibold'
                          : field === 'weightKg'
                          ? 'text-cad font-semibold'
                          : 'text-ink-secondary'
                      }`}
                      title={label}
                    >
                      {label}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={form[field]}
                      onFocus={() => setActiveField(field)}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (field === 'stature') {
                          const num = Number(val);
                          const suggestedW =
                            Number.isFinite(num) && num > 75
                              ? String(estimateExpectedWeightKg(num, cohort?.stage ?? 'PRIMARY'))
                              : form.weightKg;
                          setForm({ ...form, stature: val, weightKg: suggestedW });
                        } else {
                          setForm({ ...form, [field]: val });
                        }
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg border bg-canvas text-xs font-mono tabular-nums ${
                        isActive ? 'border-ergo ring-1 ring-ergo' : 'border-hairline'
                      }`}
                    />
                  </div>
                );
              })}

              {entryMode === 'FULL' &&
                (
                  [
                    ['trunkLength', t.measurements.trunkLength],
                    ['thighLength', t.measurements.thighLength],
                    ['lowerLegLength', t.measurements.lowerLegLength],
                    ['upperArmLength', t.measurements.upperArmLength],
                    ['forearmLength', t.measurements.forearmLength],
                    ['shoulderBreadth', t.measurements.shoulderBreadth],
                    ['elbowToElbowBreadth', t.measurements.elbowToElbowBreadth],
                    ['sittingShoulderHeight', t.measurements.sittingShoulderHeight],
                    ['buttockKneeLength', t.measurements.buttockKneeLength],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-xs font-medium text-ink-secondary mb-1 truncate" title={label}>
                      {label}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={form[field]}
                      onFocus={() => setActiveField(field)}
                      onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                      placeholder="Auto"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas text-xs font-mono tabular-nums"
                    />
                  </div>
                ))}
            </div>

            {(form.specialNeedsProfile === 'WHEELCHAIR' ||
              form.specialNeedsProfile === 'MOTOR_SUPPORT') && (
              <div className="p-3.5 rounded-xl bg-cad-soft/60 border border-cad/25 space-y-2.5">
                <div className="text-xs font-semibold text-cad">
                  {t.cohorts.wheelchairParams}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(
                    [
                      ['wheelchairSeatHeight', t.measurements.wheelchairSeatHeight],
                      ['wheelchairArmrestHeight', t.measurements.wheelchairArmrestHeight],
                      ['wheelchairWidth', t.measurements.wheelchairWidth],
                      ['forwardReach', t.measurements.forwardReach],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="block text-[11px] font-medium text-ink-secondary mb-1 truncate" title={label}>
                        {label}
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={form[field]}
                        onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-mono tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline">
              <span className="text-xs text-ink-muted">
                {isAr
                  ? 'انقر على أي معلم تشريحي لتحديد القياس والتحقق من معادلة ISO الخاصة به.'
                  : 'Click any landmark on the body diagram to highlight and inspect its ISO rule.'}
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ergo text-white text-xs font-medium active:scale-[0.98]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.cohorts.addStudent}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Students Table */}
        <div className="rounded-xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="border-b border-hairline bg-subtle text-ink-secondary">
                <tr>
                  <th className="py-2.5 px-3 text-start font-medium">{t.cohorts.studentCode}</th>
                  <th className="py-2.5 px-2 text-start font-medium">{t.cohorts.sex}</th>
                  <th className="py-2.5 px-2 text-end font-mono font-medium">{t.cohorts.age}</th>
                  <th className="py-2.5 px-2 text-end font-mono font-medium">{isAr ? 'القامة' : 'Stature'}</th>
                  <th className="py-2.5 px-2 text-end font-mono font-medium text-cad">{isAr ? 'الوزن (كغ)' : 'Weight (kg)'}</th>
                  <th className="py-2.5 px-2 text-end font-mono font-medium">{isAr ? 'المأبض' : 'Popliteal'}</th>
                  <th className="py-2.5 px-2 text-end font-mono font-medium">{isAr ? 'أرداف–مأبض' : 'BPL'}</th>
                  <th className="py-2.5 px-2 text-end font-mono font-medium">{isAr ? 'المرفق' : 'Elbow'}</th>
                  <th className="py-2.5 px-2 text-end font-mono font-medium">{isAr ? 'الورك' : 'Hip'}</th>
                  <th className="py-2.5 px-2 text-start font-medium">{t.cohorts.specialNeeds}</th>
                  <th className="py-2.5 px-2 text-start font-medium">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 px-3 text-end font-medium">{t.common.delete}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {(cohort?.students ?? []).map((s) => (
                  <tr
                    key={s.id}
                    className={s.hasOutlierWarning ? 'bg-warn-soft/50' : 'hover:bg-subtle/50'}
                  >
                    <td className="py-2.5 px-3 font-mono font-medium">{s.studentCode}</td>
                    <td className="py-2.5 px-2">{s.sex === 'F' ? t.common.female : t.common.male}</td>
                    <td className="py-2.5 px-2 text-end font-mono tabular-nums">{s.age}</td>
                    <td className="py-2.5 px-2 text-end font-mono tabular-nums">{s.stature}</td>
                    <td className="py-2.5 px-2 text-end font-mono tabular-nums font-semibold text-cad">{s.weightKg ?? '—'}</td>
                    <td className="py-2.5 px-2 text-end font-mono tabular-nums font-semibold text-ergo">{s.poplitealHeight}</td>
                    <td className="py-2.5 px-2 text-end font-mono tabular-nums">{s.buttockPoplitealLen}</td>
                    <td className="py-2.5 px-2 text-end font-mono tabular-nums">{s.sittingElbowHeight}</td>
                    <td className="py-2.5 px-2 text-end font-mono tabular-nums">{s.hipBreadthSit}</td>
                    <td className="py-2.5 px-2 text-ink-secondary">{t.specialNeeds[s.specialNeedsProfile]}</td>
                    <td className="py-2.5 px-2">
                      {s.hasOutlierWarning ? (
                        <span
                          className="inline-flex items-center gap-1 text-warn font-medium"
                          title={s.outlierNotes ?? ''}
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>{t.common.warning}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-ergo">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>OK</span>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-end">
                      <button
                        type="button"
                        onClick={() => deleteStudent(s.id)}
                        className="p-1 rounded text-ink-muted hover:text-danger"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <CameraMeasureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onApply={applyCameraEstimate}
      />
    </AppShell>
  );
}
