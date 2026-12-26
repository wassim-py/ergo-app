'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Accessibility, AlertTriangle, BarChart3, Box, Plus, Scale, Trash2, Users } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import { WILAYAS } from '@/lib/data/wilayas';
import { ALL_STAGES, type Stage } from '@/lib/anthropometry/validation';

interface CohortRow {
  id: string;
  name: string;
  nameAr: string | null;
  wilayaCode: string;
  wilayaName: string;
  schoolName: string;
  stage: Stage;
  classroomLabel: string;
  sittingMinutes: number;
  studentCount: number;
  meanStature: number;
  meanWeightKg?: number;
  inclusiveCount?: number;
  outliersCount: number;
  latestAccommodationRate: number | null;
}

export default function CohortsPage() {
  const { locale, t } = useAppSettings();
  const isAr = locale === 'ar';
  const [cohorts, setCohorts] = useState<CohortRow[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [wilayaCode, setWilayaCode] = useState('18');
  const [schoolName, setSchoolName] = useState('');
  const [stage, setStage] = useState<Stage>('PRIMARY');
  const [classroomLabel, setClassroomLabel] = useState('4AP-A');
  const [sittingMinutes, setSittingMinutes] = useState(45);

  async function load() {
    const res = await fetch('/api/cohorts');
    const data = await res.json();
    setCohorts(data?.cohorts ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/cohorts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        nameAr: nameAr || null,
        wilayaCode,
        schoolName,
        stage,
        classroomLabel,
        sittingMinutes,
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setName('');
      setNameAr('');
      setSchoolName('');
      load();
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/cohorts/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-hairline">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-ink-primary">{t.cohorts.title}</h1>
            <p className="text-sm text-ink-secondary">{t.cohorts.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-ergo text-white text-sm font-medium hover:opacity-95 active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>{t.cohorts.newCohort}</span>
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-xl border border-hairline bg-surface p-5 space-y-4 shadow-[var(--shadow-card)]"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">
                  {isAr ? 'اسم الفوج (بالإنجليزية)' : 'Cohort Title (English)'}
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jijel Primary — 5AP-B"
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">
                  {isAr ? 'اسم الفوج (بالعربية)' : 'Cohort Title (Arabic)'}
                </label>
                <input
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="ابتدائية جيجل — 5 ابتدائي ب"
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">
                  {t.cohorts.wilaya}
                </label>
                <select
                  value={wilayaCode}
                  onChange={(e) => setWilayaCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm"
                >
                  {WILAYAS.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} — {isAr ? w.nameAr : w.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">
                  {t.cohorts.schoolName}
                </label>
                <input
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="CEM / Ecole Primaire..."
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">
                  {t.cohorts.stage}
                </label>
                <select
                  value={stage}
                  onChange={(e) => setStage(e.target.value as Stage)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm"
                >
                  {ALL_STAGES.map((st) => (
                    <option key={st} value={st}>{t.stages[st]}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1">
                    {t.cohorts.classroomLabel}
                  </label>
                  <input
                    required
                    value={classroomLabel}
                    onChange={(e) => setClassroomLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1">
                    {t.cohorts.sittingMinutes}
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={120}
                    value={sittingMinutes}
                    onChange={(e) => setSittingMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg border border-hairline text-xs font-medium"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-ergo text-white text-xs font-medium"
              >
                {t.common.create}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {cohorts.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-hairline bg-surface p-5 flex flex-col justify-between space-y-4 shadow-[var(--shadow-card)]"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-subtle text-xs font-mono text-ink-secondary">
                    {c.wilayaCode} · {c.wilayaName}
                  </span>
                  <span className="text-xs font-medium text-cad">{t.stages[c.stage]}</span>
                </div>
                <h2 className="font-semibold text-base text-ink-primary">
                  {isAr && c.nameAr ? c.nameAr : c.name}
                </h2>
                <p className="text-xs text-ink-secondary">
                  {c.schoolName} · <span className="font-mono">{c.classroomLabel}</span>
                </p>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-3 border-t border-hairline text-xs">
                <div>
                  <div className="text-ink-muted">{t.common.students}</div>
                  <div className="font-mono font-semibold text-sm tabular-nums flex items-center gap-1 mt-0.5">
                    <Users className="w-3.5 h-3.5 text-cad" />
                    {c.studentCount}
                  </div>
                </div>
                <div>
                  <div className="text-ink-muted">{isAr ? 'القامة' : 'Stature'}</div>
                  <div className="font-mono font-semibold text-sm tabular-nums mt-0.5">
                    {c.meanStature} cm
                  </div>
                </div>
                <div>
                  <div className="text-ink-muted">{isAr ? 'الوزن' : 'Weight'}</div>
                  <div className="font-mono font-semibold text-sm tabular-nums flex items-center gap-1 mt-0.5">
                    <Scale className="w-3 h-3 text-timber" />
                    {c.meanWeightKg ? `${c.meanWeightKg} kg` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-ink-muted">{t.common.accommodated}</div>
                  <div className="font-mono font-semibold text-sm tabular-nums text-ergo mt-0.5">
                    {c.latestAccommodationRate ?? '—'}%
                  </div>
                </div>
              </div>

              {(c.inclusiveCount ?? 0) > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-cad bg-cad-soft px-2.5 py-1.5 rounded-lg font-medium">
                  <Accessibility className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {c.inclusiveCount}{' '}
                    {isAr ? 'تلميذ من ذوي الاحتياجات (فصل دامج)' : 'inclusive student(s) integrated'}
                  </span>
                </div>
              )}

              {c.outliersCount > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-warn bg-warn-soft px-2.5 py-1.5 rounded-lg">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{c.outliersCount} {t.cohorts.outlierFlag}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-hairline">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/cohorts/${c.id}`}
                    className="px-3 py-1.5 rounded-lg bg-ergo text-white text-xs font-medium hover:opacity-95"
                  >
                    {isAr ? 'فتح القياسات' : 'Open Data'}
                  </Link>
                  <Link
                    href={`/analytics?cohortId=${c.id}`}
                    className="p-1.5 rounded-lg border border-hairline hover:bg-subtle text-cad"
                    title={t.nav.analytics}
                  >
                    <BarChart3 className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/studio?cohortId=${c.id}`}
                    className="p-1.5 rounded-lg border border-hairline hover:bg-subtle text-ergo"
                    title={t.nav.studio}
                  >
                    <Box className="w-4 h-4" />
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors"
                  title={t.common.delete}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
