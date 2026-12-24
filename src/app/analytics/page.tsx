'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import {
  ALL_MEASUREMENT_KEYS,
  validateAndNormalizeStudent,
  type AnthropometricKey,
  type NormalizedStudentRecord,
} from '@/lib/anthropometry/validation';
import {
  buildHistogramWithNormalCurve,
  computeRegression,
  computeVariableStats,
  extractCohortVariableValues,
} from '@/lib/statistics/descriptive';
import {
  BoxplotComparison,
  HistogramChart,
  ScatterRegressionPlot,
} from '@/components/charts/AnalyticsCharts';

interface CohortOption {
  id: string;
  name: string;
  nameAr: string | null;
}

export default function AnalyticsPage() {
  const { locale, t } = useAppSettings();
  const isAr = locale === 'ar';

  const [cohorts, setCohorts] = useState<CohortOption[]>([]);
  const [selectedCohortId, setSelectedCohortId] = useState<string>('');
  const [students, setStudents] = useState<NormalizedStudentRecord[]>([]);
  const [sexFilter, setSexFilter] = useState<'ALL' | 'M' | 'F'>('ALL');
  const [activeVar, setActiveVar] = useState<AnthropometricKey>('poplitealHeight');

  useEffect(() => {
    const urlId = new URLSearchParams(window.location.search).get('cohortId');
    fetch('/api/cohorts')
      .then((r) => r.json())
      .then((d) => {
        const list: CohortOption[] = d?.cohorts ?? [];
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
        const stage = d?.cohort?.stage;
        setStudents(raw.map((s: NormalizedStudentRecord) => validateAndNormalizeStudent(s, stage)));
      });
  }, [selectedCohortId]);

  const filtered = useMemo(
    () => (sexFilter === 'ALL' ? students : students.filter((s) => s.sex === sexFilter)),
    [students, sexFilter]
  );

  const summaryRows = useMemo(
    () =>
      ALL_MEASUREMENT_KEYS.slice(0, 12).map((k) =>
        computeVariableStats(extractCohortVariableValues(filtered, k), k)
      ),
    [filtered]
  );

  const activeStats = useMemo(
    () => computeVariableStats(extractCohortVariableValues(filtered, activeVar), activeVar),
    [filtered, activeVar]
  );
  const maleStats = useMemo(
    () =>
      computeVariableStats(
        extractCohortVariableValues(
          students.filter((s) => s.sex === 'M'),
          activeVar
        ),
        activeVar
      ),
    [students, activeVar]
  );
  const femaleStats = useMemo(
    () =>
      computeVariableStats(
        extractCohortVariableValues(
          students.filter((s) => s.sex === 'F'),
          activeVar
        ),
        activeVar
      ),
    [students, activeVar]
  );

  const histogramBins = useMemo(
    () => buildHistogramWithNormalCurve(extractCohortVariableValues(filtered, activeVar), 8),
    [filtered, activeVar]
  );

  const regression = useMemo(
    () => computeRegression(filtered, 'stature', activeVar === 'stature' ? 'poplitealHeight' : activeVar),
    [filtered, activeVar]
  );

  const unitStr = activeVar === 'weightKg' ? 'kg' : 'cm';

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-hairline">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-ink-primary">{t.analytics.title}</h1>
            <p className="text-sm text-ink-secondary">{t.analytics.subtitle}</p>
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

            <div className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-xs">
              {(['ALL', 'F', 'M'] as const).map((sx) => (
                <button
                  key={sx}
                  type="button"
                  onClick={() => setSexFilter(sx)}
                  className={`px-3 py-1.5 rounded-md font-medium ${
                    sexFilter === sx ? 'bg-ergo text-white' : 'text-ink-secondary'
                  }`}
                >
                  {sx === 'ALL' ? t.common.all : sx === 'F' ? t.common.female : t.common.male}
                </button>
              ))}
            </div>

            <select
              value={activeVar}
              onChange={(e) => setActiveVar(e.target.value as AnthropometricKey)}
              className="px-3 py-2 rounded-lg border border-hairline bg-surface text-xs font-medium"
            >
              {ALL_MEASUREMENT_KEYS.slice(0, 12).map((k) => (
                <option key={k} value={k}>
                  {t.measurements[k]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Percentile Spectrum Strip */}
        <section className="rounded-xl border border-hairline bg-surface p-4 space-y-3 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-ink-primary">
              {t.measurements[activeVar]} ({unitStr})
            </span>
            <span className="font-mono text-xs text-ergo">
              {activeStats.isApproxNormal ? t.analytics.normalDist : t.analytics.skewedDist} · CV {activeStats.cv}% · SD {activeStats.sd}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2 text-center font-mono tabular-nums">
            {[
              { lbl: 'P5', val: activeStats.percentiles.p5, bg: 'bg-warn-soft text-warn' },
              { lbl: 'P25', val: activeStats.percentiles.p25, bg: 'bg-subtle text-ink-primary' },
              { lbl: 'P50', val: activeStats.percentiles.p50, bg: 'bg-ergo-soft text-ergo' },
              { lbl: 'P75', val: activeStats.percentiles.p75, bg: 'bg-subtle text-ink-primary' },
              { lbl: 'P95', val: activeStats.percentiles.p95, bg: 'bg-cad-soft text-cad' },
            ].map((item) => (
              <div key={item.lbl} className={`rounded-lg py-2 px-3 ${item.bg}`}>
                <div className="text-xs font-semibold">{item.lbl}</div>
                <div className="text-base font-bold mt-0.5">{item.val}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 3 Scientific Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="rounded-xl border border-hairline bg-surface p-4 space-y-2 shadow-[var(--shadow-card)]">
            <h2 className="text-sm font-semibold text-ink-primary">{t.analytics.histogramTitle}</h2>
            <HistogramChart bins={histogramBins} stats={activeStats} unit={unitStr} />
          </div>

          <div className="rounded-xl border border-hairline bg-surface p-4 space-y-2 shadow-[var(--shadow-card)]">
            <h2 className="text-sm font-semibold text-ink-primary">{t.analytics.boxplotTitle}</h2>
            <BoxplotComparison
              overall={activeStats}
              male={maleStats}
              female={femaleStats}
              labels={{ all: t.common.all, male: t.common.male, female: t.common.female }}
            />
          </div>

          <div className="rounded-xl border border-hairline bg-surface p-4 space-y-2 shadow-[var(--shadow-card)]">
            <h2 className="text-sm font-semibold text-ink-primary">{t.analytics.scatterTitle}</h2>
            <ScatterRegressionPlot
              regression={regression}
              xLabel={t.measurements.stature}
              yLabel={t.measurements[activeVar === 'stature' ? 'poplitealHeight' : activeVar]}
            />
          </div>
        </div>

        {/* Full Descriptive Statistics + Percentiles Matrix */}
        <div className="rounded-xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
          <div className="px-5 py-3.5 border-b border-hairline bg-subtle flex items-center justify-between">
            <h2 className="font-semibold text-sm text-ink-primary">{t.analytics.percentileTable}</h2>
            <span className="text-sm font-mono text-ink-muted">N = {filtered.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="border-b border-hairline bg-canvas text-xs text-ink-secondary">
                <tr>
                  <th className="py-2.5 px-3 text-start font-medium">{t.analytics.variable}</th>
                  <th className="py-2.5 px-2 text-end font-mono">{t.analytics.countN}</th>
                  <th className="py-2.5 px-2 text-end font-mono">{t.analytics.mean}</th>
                  <th className="py-2.5 px-2 text-end font-mono">{t.analytics.sd}</th>
                  <th className="py-2.5 px-2 text-end font-mono">{t.analytics.cv}</th>
                  <th className="py-2.5 px-2 text-end font-mono">{t.analytics.min}</th>
                  <th className="py-2.5 px-2 text-end font-mono text-warn">P5</th>
                  <th className="py-2.5 px-2 text-end font-mono">P10</th>
                  <th className="py-2.5 px-2 text-end font-mono">P25</th>
                  <th className="py-2.5 px-2 text-end font-mono text-ergo">P50</th>
                  <th className="py-2.5 px-2 text-end font-mono">P75</th>
                  <th className="py-2.5 px-2 text-end font-mono">P90</th>
                  <th className="py-2.5 px-2 text-end font-mono text-cad">P95</th>
                  <th className="py-2.5 px-3 text-end font-mono">{t.analytics.max}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {summaryRows.map((row) => (
                  <tr
                    key={row.key}
                    onClick={() => setActiveVar(row.key)}
                    className={`cursor-pointer transition-colors ${
                      activeVar === row.key ? 'bg-ergo-soft/60' : 'hover:bg-subtle/60'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-medium text-ink-primary">{t.measurements[row.key]}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums">{row.n}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums font-semibold">{row.mean}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums">{row.sd}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums">{row.cv}%</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums text-ink-muted">{row.min}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums text-warn font-semibold">{row.percentiles.p5}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums">{row.percentiles.p10}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums">{row.percentiles.p25}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums text-ergo font-semibold">{row.percentiles.p50}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums">{row.percentiles.p75}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums">{row.percentiles.p90}</td>
                    <td className="py-2.5 px-2 text-end font-mono text-xs tabular-nums text-cad font-semibold">{row.percentiles.p95}</td>
                    <td className="py-2.5 px-3 text-end font-mono text-xs tabular-nums text-ink-muted">{row.max}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
