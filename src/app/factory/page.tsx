'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Accessibility, AlertTriangle, Award, CheckCircle2, Download, FileText, Scale, Wrench } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import type { ComputedDimensionsMm, FurnitureType } from '@/lib/ergonomics/equations';
import {
  computeStructuralMaterialSpec,
  type StructuralMaterialSpec,
} from '@/lib/ergonomics/materials';
import type { SpecialNeedsProfile, Stage } from '@/lib/anthropometry/validation';
import { CadBlueprint2D } from '@/components/studio3d/CadBlueprint2D';

interface DesignRecord {
  id: string;
  title: string;
  furnitureType: string;
  sizingMode: string;
  inclusiveVariant: string;
  accommodationRate: number;
  dimensionsJson: string;
  cohort: { id: string; name: string; nameAr: string | null; wilayaName: string; classroomLabel: string; stage: string };
  certificates: { id: string; certCode: string; issuedToFactory: string; issuedAt: string }[];
}

export default function FactoryPage() {
  const { locale, t } = useAppSettings();
  const isAr = locale === 'ar';

  const [designs, setDesigns] = useState<DesignRecord[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [factoryName, setFactoryName] = useState('Atlas School Wood & Steel Co.');
  const [issuing, setIssuing] = useState(false);

  async function load() {
    const res = await fetch('/api/designs');
    const data = await res.json();
    const list: DesignRecord[] = data?.designs ?? [];
    setDesigns(list);
    if (!selectedId && list[0]) setSelectedId(list[0].id);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = designs.find((d) => d.id === selectedId) ?? designs[0];
  const parsedJson = active
    ? (JSON.parse(active.dimensionsJson) as {
        primary: ComputedDimensionsMm;
        materialSpec?: StructuralMaterialSpec;
      })
    : null;
  const dims: ComputedDimensionsMm | null = parsedJson?.primary ?? null;
  const materialSpec: StructuralMaterialSpec | null =
    parsedJson?.materialSpec ??
    (active && dims
      ? computeStructuralMaterialSpec(
          [],
          (active.cohort.stage as Stage) || 'PRIMARY',
          (active.inclusiveVariant as SpecialNeedsProfile) || 'NONE',
          dims
        )
      : null);

  async function issueCertificate() {
    if (!active) return;
    setIssuing(true);
    try {
      await fetch('/api/certificates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          designId: active.id,
          issuedToFactory: factoryName,
        }),
      });
      await load();
    } finally {
      setIssuing(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="space-y-1.5 pb-4 border-b border-hairline max-w-3xl">
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">{t.factory.title}</h1>
          <p className="text-sm text-ink-secondary">{t.factory.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Approved Designs Queue */}
          <div className="xl:col-span-4 rounded-xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
            <div className="px-4 py-3 border-b border-hairline bg-subtle font-semibold text-sm text-ink-primary">
              {t.factory.approvedSpecs} ({designs.length})
            </div>
            <div className="divide-y divide-hairline max-h-[760px] overflow-y-auto">
              {designs.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedId(d.id)}
                  className={`w-full text-start p-4 transition-colors ${
                    active?.id === d.id ? 'bg-ergo-soft/60' : 'hover:bg-subtle/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-ink-primary">{d.title}</span>
                    <span className="font-mono text-xs text-ergo font-semibold tabular-nums">
                      {d.accommodationRate}%
                    </span>
                  </div>
                  <div className="text-xs text-ink-secondary mt-1">
                    {isAr && d.cohort.nameAr ? d.cohort.nameAr : d.cohort.name} ·{' '}
                    <span className="font-mono">{d.cohort.stage}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {d.inclusiveVariant !== 'NONE' && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cad-soft text-cad text-[11px] font-mono font-semibold">
                        <Accessibility className="w-3 h-3" />
                        {d.inclusiveVariant}
                      </span>
                    )}
                    {d.certificates.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-ergo">
                        <Award className="w-3.5 h-3.5" />
                        <span>{d.certificates[0].certCode}</span>
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Live 2D Blueprint + Dynamic EN 1729-2 Cut-List + Certificate Issuer */}
          <div className="xl:col-span-8 space-y-5">
            {active && dims && materialSpec && (
              <>
                <div className="rounded-xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
                  <div className="p-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-lg text-ink-primary">{active.title}</h2>
                      <p className="text-xs font-mono text-ink-muted">
                        {active.cohort.stage} · {active.furnitureType} · {active.sizingMode} · {active.inclusiveVariant}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/api/designs/${active.id}/dxf`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cad text-white text-xs font-medium"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t.studio.exportDxf}</span>
                      </a>
                      <Link
                        href={`/reports/${active.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-subtle text-xs font-medium"
                      >
                        <FileText className="w-3.5 h-3.5 text-timber" />
                        <span>{t.studio.openReport}</span>
                      </Link>
                    </div>
                  </div>

                  {/* Interactive 2D Orthographic Blueprint Preview */}
                  <div className="h-[390px]">
                    <CadBlueprint2D
                      dimensions={dims}
                      furnitureType={active.furnitureType as FurnitureType}
                      title={active.title}
                      cohortLabel={`${active.cohort.wilayaName} ${active.cohort.classroomLabel}`}
                      locale={locale}
                      materialSpec={materialSpec}
                    />
                  </div>
                </div>

                {/* Weight & EN 1729-2 Structural Load Summary + Dynamic Cut-List */}
                <div className="rounded-xl border border-hairline bg-surface p-5 space-y-4 shadow-[var(--shadow-card)]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-1.5">
                      <Wrench className="w-4 h-4 text-timber" />
                      <span>{t.factory.cutListTitle}</span>
                    </h3>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-ergo-soft text-ergo text-xs font-mono font-bold">
                      <Scale className="w-3.5 h-3.5" />
                      <span>
                        {isAr ? materialSpec.en1729LoadClassAr : materialSpec.en1729LoadClass} · {materialSpec.designStaticLoadKg} kg
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-lg bg-subtle">
                      <div className="text-ink-muted">{isAr ? 'متوسط الوزن' : 'Mean Weight'}</div>
                      <div className="font-mono font-bold text-ink-primary mt-0.5 tabular-nums">{materialSpec.meanWeightKg} kg</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-subtle">
                      <div className="text-ink-muted">{isAr ? 'المئين P95 / الأقصى' : 'P95 / Max Weight'}</div>
                      <div className="font-mono font-bold text-cad mt-0.5 tabular-nums">
                        {materialSpec.p95WeightKg} / {materialSpec.maxWeightKg} kg
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-subtle">
                      <div className="text-ink-muted">{isAr ? 'مقطع الفولاذ' : 'Steel Gauge'}</div>
                      <div className="font-mono font-bold text-ink-primary mt-0.5 tabular-nums">
                        Ø{materialSpec.steelTubeDiaMm}×{materialSpec.steelWallMm} mm
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-subtle">
                      <div className="text-ink-muted">{isAr ? 'أمان الحواف' : 'Edge Radius'}</div>
                      <div className="font-mono font-bold text-ergo mt-0.5 tabular-nums">R{materialSpec.edgeRadiusMm} mm</div>
                    </div>
                  </div>

                  {materialSpec.weightEscalated && (
                    <div className="p-3 rounded-lg bg-warn-soft text-warn text-xs flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{isAr ? materialSpec.escalationReasonAr : materialSpec.escalationReasonEn}</span>
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead className="border-b border-hairline bg-canvas text-ink-secondary">
                        <tr>
                          <th className="py-2 px-3 text-start font-mono">Code</th>
                          <th className="py-2 px-3 text-start">{isAr ? 'الجزء' : 'Component'}</th>
                          <th className="py-2 px-3 text-start">{isAr ? 'المادة (EN 1729-2)' : 'Material (EN 1729-2)'}</th>
                          <th className="py-2 px-3 text-end font-mono">{isAr ? 'المواصفة (مم)' : 'Spec (mm)'}</th>
                          <th className="py-2 px-3 text-end font-mono">{isAr ? 'التفاوت' : 'Tol.'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {materialSpec.cutList.map((row) => (
                          <tr key={row.code} className={row.isInclusivePart ? 'bg-cad-soft/35' : ''}>
                            <td className="py-2 px-3 font-mono font-semibold text-cad whitespace-nowrap">{row.code}</td>
                            <td className="py-2 px-3 font-medium text-ink-primary">
                              {isAr ? row.componentAr : row.componentEn}
                            </td>
                            <td className="py-2 px-3 text-ink-secondary">
                              {isAr ? row.materialAr : row.materialEn}
                            </td>
                            <td className="py-2 px-3 text-end font-mono tabular-nums">{row.dimensionsSpec}</td>
                            <td className="py-2 px-3 text-end font-mono whitespace-nowrap">{row.tolerance}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Compliance Certificate Issuer */}
                <div className="rounded-xl border border-hairline bg-surface p-5 space-y-4 shadow-[var(--shadow-card)]">
                  <div className="flex items-center gap-2 font-semibold text-base text-ink-primary">
                    <Award className="w-4 h-4 text-ergo" />
                    <h2>{t.factory.issueCert}</h2>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      value={factoryName}
                      onChange={(e) => setFactoryName(e.target.value)}
                      placeholder={t.factory.factoryName}
                      className="flex-1 px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm"
                    />
                    <button
                      type="button"
                      disabled={issuing}
                      onClick={issueCertificate}
                      className="px-4 py-2 rounded-lg bg-ergo text-white text-xs font-medium active:scale-[0.98]"
                    >
                      {issuing ? t.common.loading : t.factory.issueCert}
                    </button>
                  </div>

                  {active.certificates.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-hairline">
                      {active.certificates.map((cert) => (
                        <div
                          key={cert.id}
                          className="p-3 rounded-lg bg-ergo-soft flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 text-ergo font-medium">
                            <CheckCircle2 className="w-4 h-4" />
                            <span className="font-mono font-bold">{cert.certCode}</span>
                            <span>— {cert.issuedToFactory}</span>
                          </div>
                          <Link
                            href={`/verify/${encodeURIComponent(cert.certCode)}`}
                            className="font-medium text-cad hover:underline"
                          >
                            {t.factory.verifyUrl} →
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
