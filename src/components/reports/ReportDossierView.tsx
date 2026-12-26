'use client';

import React from 'react';
import Link from 'next/link';
import { Languages } from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brand';
import { useAppSettings } from '@/i18n/LocaleProvider';
import type { ComputedDimensionsMm } from '@/lib/ergonomics/equations';
import type {
  En1729DistributionReport,
  MismatchBreakdown,
  TierSpec,
} from '@/lib/ergonomics/accommodation';
import type { StructuralMaterialSpec } from '@/lib/ergonomics/materials';
import type { SpecialNeedsProfile, Stage } from '@/lib/anthropometry/validation';
import { PrintButton } from '@/components/reports/PrintButton';
import { BrandLogo } from '@/components/brand/BrandLogo';

export interface ReportDossierProps {
  designId: string;
  title: string;
  createdAtIso: string;
  accommodationRate: number;
  inclusiveVariant: SpecialNeedsProfile;
  cohortName: string;
  cohortNameAr: string | null;
  schoolName: string;
  wilayaCode: string;
  wilayaName: string;
  cohortStage: Stage;
  studentCount: number;
  certCode: string;
  verifyPath: string;
  qrDataUrl: string;
  dimensions: ComputedDimensionsMm;
  tiers?: TierSpec[];
  mismatch: MismatchBreakdown;
  materialSpec: StructuralMaterialSpec;
  en1729Dist: En1729DistributionReport;
}

export function ReportDossierView(props: ReportDossierProps) {
  const { locale, t, toggleLocale } = useAppSettings();
  const isAr = locale === 'ar';

  const {
    designId,
    title,
    createdAtIso,
    accommodationRate,
    inclusiveVariant,
    cohortName,
    cohortNameAr,
    schoolName,
    wilayaCode,
    wilayaName,
    cohortStage,
    studentCount,
    certCode,
    verifyPath,
    qrDataUrl,
    dimensions: d,
    tiers,
    mismatch,
    materialSpec,
    en1729Dist,
  } = props;

  const hasInclusiveProfile =
    inclusiveVariant !== 'NONE' || en1729Dist.inclusiveStudentsCount > 0;

  const unitMm = isAr ? 'مم' : 'mm';
  const unitKg = isAr ? 'كغ' : 'kg';
  const formattedDate = new Date(createdAtIso).toLocaleDateString(
    isAr ? 'ar-DZ' : 'en-GB'
  );

  const dimensionRows: [string, string, string][] = [
    ['SH', isAr ? 'ارتفاع سطح الجلوس' : 'Seat Height', `${d.seatHeightMm} ${unitMm}`],
    ['SD', isAr ? 'عمق المقعد' : 'Seat Depth', `${d.seatDepthMm} ${unitMm}`],
    ['SW', isAr ? 'عرض المقعد' : 'Seat Width', `${d.seatWidthMm} ${unitMm}`],
    ['BH', isAr ? 'ارتفاع مسند الظهر' : 'Backrest Upper Height', `${d.backrestHeightMm} ${unitMm}`],
    ['BW', isAr ? 'عرض مسند الظهر' : 'Backrest Width', `${d.backrestWidthMm} ${unitMm}`],
    ['α_back', isAr ? 'زاوية ميل مسند الظهر' : 'Backrest Inclination', `${d.backrestAngleDeg}°`],
    ['α_seat', isAr ? 'زاوية ميل المقعد' : 'Seat Surface Tilt', `${d.seatAngleDeg}°`],
    ['DH', isAr ? 'ارتفاع سطح الطاولة' : 'Desk Surface Height', `${d.deskHeightMm} ${unitMm}`],
    ['DIFF', isAr ? 'الفرق العمودي (طاولة–مقعد)' : 'Seat-to-Desk Differential', `${d.seatDeskDiffMm} ${unitMm}`],
    ['UTC', isAr ? 'خلوص الفخذ السفلي' : 'Under-Desk Thigh Clearance', `${d.underDeskThighClearMm} ${unitMm}`],
    ['UKD', isAr ? 'عمق فراغ الركبة والساق' : 'Under-Desk Knee Depth', `${d.underDeskKneeDepthMm} ${unitMm}`],
    ['DW × DD', isAr ? 'أبعاد سطح العمل' : 'Desk Worktop Envelope', `${d.deskWidthMm} × ${d.deskDepthMm} ${unitMm}`],
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink-primary py-8 px-4 sm:px-8">
      {/* Screen-only toolbar */}
      <div className="no-print max-w-4xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/studio"
          className="px-3.5 py-2 rounded-lg border border-hairline bg-surface text-xs font-medium hover:bg-subtle"
        >
          {isAr ? '→ العودة إلى قمرة 3D' : '← Back to 3D Studio'}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-hairline bg-surface text-xs font-medium hover:bg-subtle"
          >
            <Languages className="w-3.5 h-3.5 text-brand" />
            <span>{t.common.language}</span>
          </button>
          <a
            href={`/api/designs/${designId}/dxf`}
            className="px-3.5 py-2 rounded-lg bg-cad text-white text-xs font-medium"
          >
            {isAr ? 'تنزيل مخطط AutoCAD (.DXF)' : 'Download AutoCAD .DXF'}
          </a>
          <PrintButton />
        </div>
      </div>

      {/* Print-ready A4 Engineering Dossier */}
      <article className="max-w-4xl mx-auto rounded-xl border border-hairline bg-surface p-8 space-y-7 shadow-[var(--shadow-card)] print-sheet">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-hairline">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <BrandLogo size="md" variant="badge" />
              <div>
                <h1 className="font-display text-xl font-bold tracking-tight flex items-center gap-2">
                  <span>{isAr ? BRAND_CONFIG.name.ar : BRAND_CONFIG.name.en}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-signal-graphic inline-block" aria-hidden="true" />
                </h1>
                <p className="text-xs font-mono text-ink-muted">
                  {BRAND_CONFIG.standardsBadge} · {BRAND_CONFIG.domain}
                </p>
              </div>
            </div>
            <h2 className="text-lg font-semibold pt-2">{title}</h2>
            <p className="text-xs text-ink-secondary">
              {isAr && cohortNameAr ? cohortNameAr : cohortName} · {schoolName} ({wilayaCode} — {wilayaName}) ·{' '}
              <strong>{t.stages[cohortStage]}</strong>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-end text-xs">
              <div className="font-mono font-semibold text-ergo">
                {isAr ? `شهادة ${certCode}` : `CERT ${certCode}`}
              </div>
              <div className="text-ink-muted">{formattedDate}</div>
              <div className="font-mono text-ink-secondary">
                {isAr ? `العدد: ${studentCount}` : `N = ${studentCount}`}
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrDataUrl} alt={certCode} className="w-20 h-20 border border-hairline rounded bg-white p-1" />
          </div>
        </header>

        {/* Summary Metrics */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-subtle">
            <div className="text-ink-muted">{t.common.accommodated}</div>
            <div className="text-xl font-bold font-mono text-ergo tabular-nums mt-1">
              {accommodationRate}%
            </div>
          </div>
          <div className="p-3 rounded-lg bg-subtle">
            <div className="text-ink-muted">
              {isAr ? 'وزن الفوج (المتوسط / P95)' : 'Cohort Weight (Mean / P95)'}
            </div>
            <div className="text-lg font-bold font-mono text-cad tabular-nums mt-1">
              {materialSpec.meanWeightKg} / {materialSpec.p95WeightKg} {unitKg}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-subtle">
            <div className="text-ink-muted">
              {isAr ? 'الحمل الساكن (EN 1729-2)' : 'EN 1729-2 Static Load'}
            </div>
            <div className="text-lg font-bold font-mono text-timber tabular-nums mt-1">
              ≥ {materialSpec.designStaticLoadKg} {unitKg}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-subtle">
            <div className="text-ink-muted">{t.cohorts.specialNeeds}</div>
            <div className="text-sm font-semibold mt-1">{t.specialNeeds[inclusiveVariant]}</div>
          </div>
        </section>

        {/* EN 1729-2 Weight × Stage Manufacturing Material Engineering */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold border-b border-hairline pb-2">
            {isAr
              ? 'مواصفات مواد التصنيع والتحمّل الهيكلي حسب الوزن والطور (EN 1729-2)'
              : 'EN 1729-2 Stage & Weight Structural Material Specification'}
          </h3>
          <div className="p-3.5 rounded-lg bg-subtle text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
              <span className="text-ergo">
                {isAr ? materialSpec.en1729LoadClassAr : materialSpec.en1729LoadClass}
              </span>
              <span className="font-mono text-ink-secondary">
                {isAr
                  ? `الوزن الأقصى: ${materialSpec.maxWeightKg} كغ · قوة التحمل: ${materialSpec.designStaticLoadN} نيوتن`
                  : `Max Weight: ${materialSpec.maxWeightKg} kg · Safety Load: ${materialSpec.designStaticLoadN} N`}
              </span>
            </div>
            {materialSpec.weightEscalated && (
              <div className="p-2 rounded bg-warn-soft text-warn font-medium">
                {isAr ? materialSpec.escalationReasonAr : materialSpec.escalationReasonEn}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-ink-secondary">
              <div>
                <strong className="text-ink-primary">
                  {isAr ? 'قشرة المقعد والظهر:' : 'Seat & Back Shell:'}
                </strong>{' '}
                {isAr ? materialSpec.seatShellAr : materialSpec.seatShellEn}
              </div>
              <div>
                <strong className="text-ink-primary">
                  {isAr ? 'سطح الطاولة:' : 'Desktop Worktop:'}
                </strong>{' '}
                {isAr ? materialSpec.desktopMaterialAr : materialSpec.desktopMaterialEn}
              </div>
              <div>
                <strong className="text-ink-primary">
                  {isAr ? 'هيكل الكرسي:' : 'Chair Frame:'}
                </strong>{' '}
                {isAr ? materialSpec.chairFrameSpecAr : materialSpec.chairFrameSpecEn}
              </div>
              <div>
                <strong className="text-ink-primary">
                  {isAr ? 'هيكل الطاولة:' : 'Desk Frame:'}
                </strong>{' '}
                {isAr ? materialSpec.deskFrameSpecAr : materialSpec.deskFrameSpecEn}
              </div>
            </div>
          </div>
        </section>

        {/* UNESCO / UNICEF / ADA Universal & Inclusive Compliance Block */}
        {hasInclusiveProfile && (
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold border-b border-hairline pb-2 text-cad">
              {isAr
                ? 'مطابقة التعليم الشامل والدامج لليونسكو واليونيسيف (ADA / EN 1729-2)'
                : 'UNESCO & UNICEF Inclusive Classroom Compliance (ADA / EN 1729-2)'}
            </h3>
            <div className="p-3.5 rounded-lg bg-cad-soft/45 border border-cad/20 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-cad">
                <span>
                  {isAr
                    ? 'التعليم للجميع · فصل دراسي دامج وصديق للطفل (المطالبتان 5 و 6)'
                    : 'Education for All · Child-Friendly Accessible Classroom (Claims 5 & 6)'}
                </span>
                <span className="font-mono">
                  {isAr
                    ? `التلاميذ ذوو الاحتياجات في الفوج: ${en1729Dist.inclusiveStudentsCount}`
                    : `Inclusive Students in Cohort: ${en1729Dist.inclusiveStudentsCount}`}
                </span>
              </div>
              {d.isWheelchairAccessible && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px] pt-1">
                  <div className="p-2 rounded bg-surface">
                    {isAr ? 'الارتفاع القابل للتعديل: 650–850 مم' : 'Adj. Height: 650–850 mm'}
                  </div>
                  <div className="p-2 rounded bg-surface">
                    {isAr
                      ? `عرض الولوج Cw: ${d.wheelchairAccessWidthMm ?? 780} مم`
                      : `Access Cw: ${d.wheelchairAccessWidthMm ?? 780} mm`}
                  </div>
                  <div className="p-2 rounded bg-surface">
                    {isAr
                      ? `عمق الركبة: ${d.wheelchairKneeDepthMm ?? 500} مم`
                      : `Knee Depth: ${d.wheelchairKneeDepthMm ?? 500} mm`}
                  </div>
                  <div className="p-2 rounded bg-surface">
                    {isAr
                      ? `التجويف: ${d.ergonomicCutoutWidthMm ?? 0}×${d.ergonomicCutoutDepthMm ?? 0} مم`
                      : `Cutout: ${d.ergonomicCutoutWidthMm ?? 0}×${d.ergonomicCutoutDepthMm ?? 0} mm`}
                  </div>
                </div>
              )}
              {(isAr ? materialSpec.inclusiveAddonsAr : materialSpec.inclusiveAddonsEn).length > 0 && (
                <ul className="list-disc ps-4 space-y-1 text-ink-secondary">
                  {(isAr ? materialSpec.inclusiveAddonsAr : materialSpec.inclusiveAddonsEn).map(
                    (item, idx) => (
                      <li key={idx}>{item}</li>
                    )
                  )}
                </ul>
              )}
            </div>
          </section>
        )}

        {/* 12 Parametric Dimensions Table (Single Active Language Only) */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold border-b border-hairline pb-2">
            {isAr
              ? 'الأبعاد الإرغونومية المعتمدة بالمليمتر (ISO 5970 / EN 1729)'
              : 'ISO 5970 / EN 1729 Computed Specification (Millimeters)'}
          </h3>
          <table className="w-full text-xs text-start">
            <thead className="bg-subtle text-ink-secondary border-b border-hairline">
              <tr>
                <th className="py-2 px-3 text-start font-mono">{isAr ? 'الرمز' : 'Code'}</th>
                <th className="py-2 px-3 text-start">{isAr ? 'البعد الإرغونومي' : 'Ergonomic Dimension'}</th>
                <th className="py-2 px-3 text-end font-mono">{isAr ? 'القيمة' : 'Value'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {dimensionRows.map(([code, lbl, val]) => (
                <tr key={code}>
                  <td className="py-2 px-3 font-mono font-semibold text-cad whitespace-nowrap">{code}</td>
                  <td className="py-2 px-3">{lbl}</td>
                  <td className="py-2 px-3 text-end font-mono font-semibold tabular-nums whitespace-nowrap">{val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* EN 1729-1:2015 Bulk Classroom Procurement Distribution */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold border-b border-hairline pb-2">
            {isAr
              ? 'جدول التوزيع القياسي لمقاسات القسم (EN 1729-1:2015)'
              : 'EN 1729-1:2015 Classroom Procurement Schedule'}
          </h3>
          <p className="text-xs text-ink-secondary">
            {isAr ? en1729Dist.procurementSummaryAr : en1729Dist.procurementSummaryEn}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {en1729Dist.buckets.map((b) => (
              <div key={b.markInfo.mark} className="p-2.5 rounded-lg border border-hairline space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span style={{ color: b.markInfo.colorHex }}>
                    {isAr
                      ? `مقاس #${b.markInfo.mark} (${b.markInfo.colorAr})`
                      : `EN #${b.markInfo.mark} (${b.markInfo.colorEn})`}
                  </span>
                  <span className="font-mono">{b.studentCount}</span>
                </div>
                <div className="font-mono text-[11px] text-ink-secondary">
                  SH {b.markInfo.seatHeightMm} · DH {b.markInfo.deskHeightMm} {unitMm}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* S/M/L Breakdown */}
        {tiers && (
          <section className="space-y-3">
            <h3 className="text-sm font-bold border-b border-hairline pb-2">
              {isAr
                ? 'توزيع مقاسات القسم الثلاثية (S / M / L)'
                : '3-Size Classroom Allocation (S / M / L)'}
            </h3>
            <div className="grid grid-cols-3 gap-3 text-xs">
              {tiers.map((tier) => (
                <div key={tier.tier} className="p-3 rounded-lg border border-hairline space-y-1">
                  <div className="flex items-center justify-between font-bold">
                    <span style={{ color: tier.colorHex }}>
                      {isAr
                        ? `مقاس ${tier.tier} (${tier.colorNameAr})`
                        : `Size ${tier.tier} (${tier.colorNameEn})`}
                    </span>
                    <span className="font-mono">
                      {tier.studentCount} {t.common.students}
                    </span>
                  </div>
                  <div className="font-mono text-ink-secondary">
                    SH: {tier.dimensions.seatHeightMm} {unitMm} · DH: {tier.dimensions.deskHeightMm} {unitMm}
                  </div>
                  <div className="font-mono text-ergo">
                    {isAr ? `الملاءمة: ${tier.accommodationRate}%` : `Fit: ${tier.accommodationRate}%`}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Dynamic Manufacturing BOM Cut-List */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold border-b border-hairline pb-2">
            {isAr
              ? 'جدول المواد والقص والسماحيات الهندسية للتصنيع'
              : 'Factory Bill of Materials & Manufacturing Tolerances'}
          </h3>
          <table className="w-full text-[11px] text-start">
            <thead className="bg-subtle text-ink-secondary border-b border-hairline">
              <tr>
                <th className="py-1.5 px-2 text-start font-mono">{isAr ? 'الرمز' : 'Code'}</th>
                <th className="py-1.5 px-2 text-start">{isAr ? 'الجزء' : 'Component'}</th>
                <th className="py-1.5 px-2 text-start">{isAr ? 'المادة' : 'Material'}</th>
                <th className="py-1.5 px-2 text-end font-mono">{isAr ? 'المواصفة' : 'Spec'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {materialSpec.cutList.map((row) => (
                <tr key={row.code}>
                  <td className="py-1.5 px-2 font-mono font-semibold text-cad whitespace-nowrap">{row.code}</td>
                  <td className="py-1.5 px-2 font-medium">{isAr ? row.componentAr : row.componentEn}</td>
                  <td className="py-1.5 px-2 text-ink-secondary">{isAr ? row.materialAr : row.materialEn}</td>
                  <td className="py-1.5 px-2 text-end font-mono whitespace-nowrap">{row.dimensionsSpec}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <footer className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span>
            {isAr
              ? `صادر عن ${BRAND_CONFIG.authority.ar} · ملاءمة التعديل (±50 مم): ${mismatch.adjustableAccommodationRate}%`
              : `Generated by ${BRAND_CONFIG.authority.en} · Adjustable ±50mm Fit: ${mismatch.adjustableAccommodationRate}%`}
          </span>
          <span className="font-mono">
            {isAr ? `رابط التحقق: ${verifyPath}` : `Verify authenticity: ${verifyPath}`}
          </span>
        </footer>
      </article>
    </div>
  );
}
