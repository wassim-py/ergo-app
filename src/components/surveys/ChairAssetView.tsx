'use client';

import React from 'react';
import Link from 'next/link';
import { Languages } from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brand';
import { useAppSettings } from '@/i18n/LocaleProvider';
import { ComfortSurveyForm } from '@/components/surveys/ComfortSurveyForm';
import { BrandLogo } from '@/components/brand/BrandLogo';

export interface ChairAssetViewProps {
  assetCode: string;
  asset: {
    assetCode: string;
    sizeLabel: string;
    colorHex: string;
    rowIndex: number;
    colIndex: number;
    cohortId: string;
    cohortName: string;
    cohortNameAr: string | null;
    schoolName: string;
  } | null;
}

export function ChairAssetView({ assetCode, asset }: ChairAssetViewProps) {
  const { locale, t, toggleLocale } = useAppSettings();
  const isAr = locale === 'ar';

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-lg rounded-xl border border-hairline bg-surface p-6 space-y-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between border-b border-hairline pb-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" variant="badge" />
            <div>
              <div className="font-display font-bold text-sm flex items-center gap-1.5">
                <span>{isAr ? BRAND_CONFIG.name.ar : BRAND_CONFIG.name.en}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-signal-graphic inline-block" aria-hidden="true" />
              </div>
              <div className="text-[11px] font-mono text-ink-muted">
                {isAr ? `رمز المقعد ${assetCode}` : `Asset ${assetCode}`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-subtle text-[11px] font-medium hover:bg-canvas"
            >
              <Languages className="w-3.5 h-3.5 text-brand" />
              <span>{t.common.language}</span>
            </button>
            {asset && (
              <span
                className="px-2.5 py-1 rounded text-xs font-mono font-bold text-white"
                style={{ backgroundColor: asset.colorHex }}
              >
                {isAr ? `مقاس ${asset.sizeLabel}` : `SIZE ${asset.sizeLabel}`}
              </span>
            )}
          </div>
        </div>

        {asset ? (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-subtle text-xs space-y-1">
              <div className="font-semibold text-ink-primary">
                {isAr && asset.cohortNameAr ? asset.cohortNameAr : asset.cohortName}
              </div>
              <div className="text-ink-secondary">
                {asset.schoolName} ·{' '}
                {isAr
                  ? `الصف ${asset.rowIndex} العمود ${asset.colIndex}`
                  : `Row ${asset.rowIndex} Col ${asset.colIndex}`}
              </div>
            </div>
            <ComfortSurveyForm assetCode={asset.assetCode} cohortId={asset.cohortId} />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-warn-soft text-warn text-xs">
              {isAr ? (
                <>
                  رمز المقعد <span className="font-mono font-semibold">{assetCode}</span> غير مسجّل بعد، يمكنك إرسال تقييم عام للقسم أدناه.
                </>
              ) : (
                <>
                  Asset code <span className="font-mono font-semibold">{assetCode}</span> is unregistered, or submit general classroom feedback below.
                </>
              )}
            </div>
            <ComfortSurveyForm assetCode={assetCode} />
          </div>
        )}

        <div className="pt-2 border-t border-hairline text-center">
          <Link href="/directorate" className="text-xs text-cad hover:underline">
            {isAr ? 'عرض لوحة مؤشرات مديرية التربية ←' : 'View Directorate Telemetry Dashboard →'}
          </Link>
        </div>
      </div>
    </div>
  );
}
