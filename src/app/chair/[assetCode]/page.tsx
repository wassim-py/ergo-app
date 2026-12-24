import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { BRAND_CONFIG } from '@/config/brand';
import { ComfortSurveyForm } from '@/components/surveys/ComfortSurveyForm';
import { BrandLogo } from '@/components/brand/BrandLogo';

export const dynamic = 'force-dynamic';

export default async function ChairAssetPage({
  params,
}: {
  params: { assetCode: string };
}) {
  const assetCode = decodeURIComponent(params.assetCode);
  const asset = await prisma.chairAsset.findUnique({
    where: { assetCode },
    include: {
      design: {
        include: { cohort: true },
      },
    },
  });

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-lg rounded-xl border border-hairline bg-surface p-6 space-y-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between border-b border-hairline pb-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" variant="badge" />
            <div>
              <div className="font-display font-bold text-sm flex items-center gap-1.5">
                <span>{BRAND_CONFIG.name.en}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-signal-graphic inline-block" aria-hidden="true" />
                <span>{BRAND_CONFIG.name.ar}</span>
              </div>
              <div className="text-[11px] font-mono text-ink-muted">Asset {assetCode}</div>
            </div>
          </div>
          {asset && (
            <span
              className="px-2.5 py-1 rounded text-xs font-mono font-bold text-white"
              style={{ backgroundColor: asset.colorHex }}
            >
              SIZE {asset.sizeLabel}
            </span>
          )}
        </div>

        {asset ? (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-subtle text-xs space-y-1">
              <div className="font-semibold text-ink-primary">{asset.design.cohort.name}</div>
              <div className="text-ink-secondary">
                {asset.design.cohort.schoolName} · Row {asset.rowIndex} Col {asset.colIndex}
              </div>
            </div>
            <ComfortSurveyForm assetCode={asset.assetCode} cohortId={asset.design.cohortId} />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-warn-soft text-warn text-xs">
              Asset code <span className="font-mono font-semibold">{assetCode}</span> is unregistered, or submit general classroom feedback below.
            </div>
            <ComfortSurveyForm assetCode={assetCode} />
          </div>
        )}

        <div className="pt-2 border-t border-hairline text-center">
          <Link href="/directorate" className="text-xs text-cad hover:underline">
            View Directorate Telemetry Dashboard →
          </Link>
        </div>
      </div>
    </div>
  );
}
