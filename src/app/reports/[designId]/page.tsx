import React from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { prisma } from '@/lib/db';
import { BRAND_CONFIG } from '@/config/brand';
import type { ComputedDimensionsMm } from '@/lib/ergonomics/equations';
import type { MismatchBreakdown, TierSpec } from '@/lib/ergonomics/accommodation';
import { PrintButton } from '@/components/reports/PrintButton';
import { BrandLogo } from '@/components/brand/BrandLogo';

export const dynamic = 'force-dynamic';

export default async function ReportPage({
  params,
}: {
  params: { designId: string };
}) {
  const design = await prisma.furnitureDesign.findUnique({
    where: { id: params.designId },
    include: {
      cohort: { include: { students: true } },
      certificates: { orderBy: { issuedAt: 'desc' }, take: 1 },
      ruleProfile: true,
    },
  });

  if (!design) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          <h1 className="text-xl font-bold">Design Dossier Not Found</h1>
          <Link href="/studio" className="text-sm text-cad underline">
            Return to 3D Studio
          </Link>
        </div>
      </div>
    );
  }

  const parsedDim = JSON.parse(design.dimensionsJson) as {
    primary: ComputedDimensionsMm;
    tiers?: TierSpec[];
  };
  const d = parsedDim.primary;
  const mismatch = JSON.parse(design.mismatchBreakdownJson) as MismatchBreakdown;
  const certCode = design.certificates[0]?.certCode ?? `DRAFT-${design.id.slice(-6).toUpperCase()}`;
  const verifyPath = `/verify/${encodeURIComponent(certCode)}`;
  const qrDataUrl = await QRCode.toDataURL(`http://localhost:3000${verifyPath}`, {
    width: 140,
    margin: 1,
  });

  return (
    <div className="min-h-screen bg-canvas text-ink-primary py-8 px-4 sm:px-8">
      {/* Screen-only toolbar */}
      <div className="no-print max-w-4xl mx-auto mb-6 flex items-center justify-between">
        <Link
          href="/studio"
          className="px-3.5 py-2 rounded-lg border border-hairline bg-surface text-xs font-medium hover:bg-subtle"
        >
          ← Back to 3D Studio
        </Link>
        <div className="flex items-center gap-2">
          <a
            href={`/api/designs/${design.id}/dxf`}
            className="px-3.5 py-2 rounded-lg bg-cad text-white text-xs font-medium"
          >
            Download AutoCAD .DXF
          </a>
          <PrintButton />
        </div>
      </div>

      {/* Print-ready A4 Engineering Dossier */}
      <article className="max-w-4xl mx-auto rounded-xl border border-hairline bg-surface p-8 space-y-8 shadow-[var(--shadow-card)] print-sheet">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-hairline">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <BrandLogo size="md" variant="badge" />
              <div>
                <h1 className="font-display text-xl font-bold tracking-tight flex items-center gap-2">
                  <span>{BRAND_CONFIG.name.en}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-signal-graphic inline-block" aria-hidden="true" />
                  <span>{BRAND_CONFIG.name.ar}</span>
                </h1>
                <p className="text-xs font-mono text-ink-muted">
                  {BRAND_CONFIG.standardsBadge} · {BRAND_CONFIG.domain}
                </p>
              </div>
            </div>
            <h2 className="text-lg font-semibold pt-2">{design.title}</h2>
            <p className="text-xs text-ink-secondary">
              {design.cohort.name} · {design.cohort.schoolName} ({design.cohort.wilayaCode} — {design.cohort.wilayaName})
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-end text-xs">
              <div className="font-mono font-semibold text-ergo">CERT {certCode}</div>
              <div className="text-ink-muted">
                {new Date(design.createdAt).toLocaleDateString('en-GB')}
              </div>
              <div className="font-mono text-ink-secondary">N = {design.cohort.students.length}</div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrDataUrl} alt={certCode} className="w-20 h-20 border border-hairline rounded bg-white p-1" />
          </div>
        </header>

        {/* Summary Metrics */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-subtle">
            <div className="text-ink-muted">Accommodation Rate / الملاءمة</div>
            <div className="text-xl font-bold font-mono text-ergo tabular-nums mt-1">
              {design.accommodationRate}%
            </div>
          </div>
          <div className="p-3 rounded-lg bg-subtle">
            <div className="text-ink-muted">±50 mm Adjustable Fit</div>
            <div className="text-xl font-bold font-mono text-cad tabular-nums mt-1">
              {mismatch.adjustableAccommodationRate}%
            </div>
          </div>
          <div className="p-3 rounded-lg bg-subtle">
            <div className="text-ink-muted">Furniture Type</div>
            <div className="text-base font-semibold font-mono mt-1">{design.furnitureType}</div>
          </div>
          <div className="p-3 rounded-lg bg-subtle">
            <div className="text-ink-muted">Inclusive Profile</div>
            <div className="text-base font-semibold font-mono mt-1">{design.inclusiveVariant}</div>
          </div>
        </section>

        {/* 12 Parametric Dimensions Table */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold border-b border-hairline pb-2">
            ISO 5970 / EN 1729 Computed Specification (الأبعاد المعتمدة بالملمتر)
          </h3>
          <table className="w-full text-xs text-start">
            <thead className="bg-subtle text-ink-secondary border-b border-hairline">
              <tr>
                <th className="py-2 px-3 text-start font-mono">Code</th>
                <th className="py-2 px-3 text-start">Dimension (EN)</th>
                <th className="py-2 px-3 text-start">البعد الإرغونومي (AR)</th>
                <th className="py-2 px-3 text-end font-mono">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {[
                ['SH', 'Seat Height', 'ارتفاع سطح الجلوس', `${d.seatHeightMm} mm`],
                ['SD', 'Seat Depth', 'عمق المقعد', `${d.seatDepthMm} mm`],
                ['SW', 'Seat Width', 'عرض المقعد', `${d.seatWidthMm} mm`],
                ['BH', 'Backrest Upper Height', 'ارتفاع مسند الظهر', `${d.backrestHeightMm} mm`],
                ['BW', 'Backrest Width', 'عرض مسند الظهر', `${d.backrestWidthMm} mm`],
                ['α_back', 'Backrest Inclination', 'زاوية ميل مسند الظهر', `${d.backrestAngleDeg}°`],
                ['α_seat', 'Seat Surface Tilt', 'زاوية ميل المقعد', `${d.seatAngleDeg}°`],
                ['DH', 'Desk Surface Height', 'ارتفاع سطح الطاولة', `${d.deskHeightMm} mm`],
                ['DIFF', 'Seat-to-Desk Differential', 'الفرق العمودي', `${d.seatDeskDiffMm} mm`],
                ['UTC', 'Under-Desk Thigh Clearance', 'خلوص الفخذ السفلي', `${d.underDeskThighClearMm} mm`],
                ['UKD', 'Under-Desk Knee Depth', 'عمق فراغ الركبة والساق', `${d.underDeskKneeDepthMm} mm`],
                ['DW × DD', 'Desk Worktop Envelope', 'أبعاد سطح العمل', `${d.deskWidthMm} × ${d.deskDepthMm} mm`],
              ].map(([code, enLbl, arLbl, val]) => (
                <tr key={code}>
                  <td className="py-2 px-3 font-mono font-semibold text-cad">{code}</td>
                  <td className="py-2 px-3">{enLbl}</td>
                  <td className="py-2 px-3 text-ink-secondary">{arLbl}</td>
                  <td className="py-2 px-3 text-end font-mono font-semibold tabular-nums">{val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* S/M/L Breakdown */}
        {parsedDim.tiers && (
          <section className="space-y-3">
            <h3 className="text-sm font-bold border-b border-hairline pb-2">
              3-Size Classroom Allocation (توزيع مقاسات القسم S / M / L)
            </h3>
            <div className="grid grid-cols-3 gap-3 text-xs">
              {parsedDim.tiers.map((tier) => (
                <div key={tier.tier} className="p-3 rounded-lg border border-hairline space-y-1">
                  <div className="flex items-center justify-between font-bold">
                    <span style={{ color: tier.colorHex }}>
                      Size {tier.tier} ({tier.colorNameEn})
                    </span>
                    <span className="font-mono">{tier.studentCount} students</span>
                  </div>
                  <div className="font-mono text-ink-secondary">
                    SH: {tier.dimensions.seatHeightMm} mm · DH: {tier.dimensions.deskHeightMm} mm
                  </div>
                  <div className="font-mono text-ergo">Fit: {tier.accommodationRate}%</div>
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between text-[11px] text-ink-muted">
          <span>Generated by {BRAND_CONFIG.authority.en}</span>
          <span className="font-mono">Verify authenticity: {verifyPath}</span>
        </footer>
      </article>
    </div>
  );
}
