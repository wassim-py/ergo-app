'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, Download, FileText, Wrench } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import type { ComputedDimensionsMm, FurnitureType } from '@/lib/ergonomics/equations';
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
  const dims: ComputedDimensionsMm | null = active
    ? (JSON.parse(active.dimensionsJson).primary as ComputedDimensionsMm)
    : null;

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
            <div className="divide-y divide-hairline max-h-[680px] overflow-y-auto">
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
                    <span className="font-mono">{d.furnitureType}</span>
                  </div>
                  {d.certificates.length > 0 && (
                    <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-mono text-cad">
                      <Award className="w-3.5 h-3.5" />
                      <span>{d.certificates[0].certCode}</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Live 2D Blueprint + Cut-List + Certificate Issuer */}
          <div className="xl:col-span-8 space-y-5">
            {active && dims && (
              <>
                <div className="rounded-xl border border-hairline bg-surface overflow-hidden shadow-[var(--shadow-card)]">
                  <div className="p-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-lg text-ink-primary">{active.title}</h2>
                      <p className="text-xs font-mono text-ink-muted">
                        {active.furnitureType} · {active.sizingMode} · {active.inclusiveVariant}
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
                  <div className="h-[380px]">
                    <CadBlueprint2D
                      dimensions={dims}
                      furnitureType={active.furnitureType as FurnitureType}
                      title={active.title}
                      cohortLabel={`${active.cohort.wilayaName} ${active.cohort.classroomLabel}`}
                      locale={locale}
                    />
                  </div>
                </div>

                {/* Cut-List & Tolerance Spec Table */}
                <div className="rounded-xl border border-hairline bg-surface p-5 space-y-3 shadow-[var(--shadow-card)]">
                  <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-timber" />
                    <span>{t.factory.cutListTitle}</span>
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead className="border-b border-hairline bg-canvas text-ink-secondary">
                        <tr>
                          <th className="py-2 px-3 text-start">{isAr ? 'الجزء' : 'Component'}</th>
                          <th className="py-2 px-3 text-start">{isAr ? 'المادة' : 'Material'}</th>
                          <th className="py-2 px-3 text-end font-mono">{isAr ? 'الأبعاد (مم)' : 'Dimensions (mm)'}</th>
                          <th className="py-2 px-3 text-end font-mono">{isAr ? 'التفاوت' : 'Tolerance'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        <tr>
                          <td className="py-2 px-3 font-medium">{isAr ? 'لوح سطح الطاولة' : 'Desktop Panel'}</td>
                          <td className="py-2 px-3 text-ink-secondary">Beech / HPL E1 (24 mm)</td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums">{dims.deskWidthMm} × {dims.deskDepthMm} × 24</td>
                          <td className="py-2 px-3 text-end font-mono">±2.0 mm</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-medium">{isAr ? 'أرجل الطاولة الفولاذية' : 'Desk Tubular Legs (×4)'}</td>
                          <td className="py-2 px-3 text-ink-secondary">Steel 32×32×1.5 mm</td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums">H = {dims.deskHeightMm - 24}</td>
                          <td className="py-2 px-3 text-end font-mono">±1.5 mm</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-medium">{isAr ? 'لوح المقعد المقعّر' : 'Contoured Seat Pan'}</td>
                          <td className="py-2 px-3 text-ink-secondary">Molded Beech (20 mm)</td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums">{dims.seatWidthMm} × {dims.seatDepthMm} × 20</td>
                          <td className="py-2 px-3 text-end font-mono">±2.0 mm</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-medium">{isAr ? 'مسند الظهر الخشبي' : 'Backrest Slat Panel'}</td>
                          <td className="py-2 px-3 text-ink-secondary">Molded Beech (20 mm)</td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums">{dims.backrestWidthMm} × 160 · α={dims.backrestAngleDeg}°</td>
                          <td className="py-2 px-3 text-end font-mono">±1.5°</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-medium">{isAr ? 'أرجل الكرسي' : 'Chair Tubular Frame (×4)'}</td>
                          <td className="py-2 px-3 text-ink-secondary">Steel Ø28×1.5 mm</td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums">H = {dims.seatHeightMm - 20}</td>
                          <td className="py-2 px-3 text-end font-mono">±1.5 mm</td>
                        </tr>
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
