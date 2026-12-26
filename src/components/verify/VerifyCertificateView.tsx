'use client';

import React from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, Languages, XCircle } from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brand';
import { useAppSettings } from '@/i18n/LocaleProvider';
import { BrandLogo } from '@/components/brand/BrandLogo';
import type { Stage } from '@/lib/anthropometry/validation';

export interface VerifyCertProps {
  code: string;
  cert: {
    certCode: string;
    issuedToFactory: string;
    issuedAtIso: string;
    standards: string[];
    designId: string;
    accommodationRate: number;
    wilayaName: string;
    classroomLabel: string;
    stage: Stage;
  } | null;
}

export function VerifyCertificateView({ code, cert }: VerifyCertProps) {
  const { locale, t, toggleLocale } = useAppSettings();
  const isAr = locale === 'ar';

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-xl border border-hairline bg-surface p-7 space-y-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between border-b border-hairline pb-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" variant="badge" />
            <div>
              <div className="font-display font-bold text-base flex items-center gap-1.5">
                <span>{isAr ? BRAND_CONFIG.name.ar : BRAND_CONFIG.name.en}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-signal-graphic inline-block" aria-hidden="true" />
              </div>
              <div className="text-[11px] font-mono text-ink-muted">{BRAND_CONFIG.standardsBadge}</div>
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
            <Award className="w-5 h-5 text-ergo" />
          </div>
        </div>

        {cert ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-ergo-soft text-ergo flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div>
                <div className="font-semibold text-sm">
                  {isAr
                    ? 'شهادة مطابقة إرغونومية سارية وموثّقة'
                    : 'Valid Ergonomic Compliance Certificate'}
                </div>
                <div className="font-mono text-xs">{cert.certCode}</div>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-subtle">
                <dt className="text-ink-muted">{isAr ? 'المصنع المعتمد' : 'Issued To Factory'}</dt>
                <dd className="font-semibold mt-0.5">{cert.issuedToFactory}</dd>
              </div>
              <div className="p-3 rounded-lg bg-subtle">
                <dt className="text-ink-muted">{isAr ? 'الفوج المستهدف' : 'Target Cohort'}</dt>
                <dd className="font-semibold mt-0.5">
                  {cert.wilayaName} · {cert.classroomLabel} ({t.stages[cert.stage]})
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-subtle">
                <dt className="text-ink-muted">{t.common.accommodated}</dt>
                <dd className="font-mono font-bold text-ergo mt-0.5">
                  {cert.accommodationRate}%
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-subtle">
                <dt className="text-ink-muted">{isAr ? 'تاريخ الإصدار' : 'Issue Date'}</dt>
                <dd className="font-mono mt-0.5">
                  {new Date(cert.issuedAtIso).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB')}
                </dd>
              </div>
            </dl>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-ink-secondary">
                {isAr ? 'المعايير المعتمدة' : 'Verified Standards'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cert.standards.map((std) => (
                  <span
                    key={std}
                    className="px-2.5 py-1 rounded-md bg-cad-soft text-cad font-mono text-[11px] font-semibold"
                  >
                    {std}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs">
              <Link href={`/reports/${cert.designId}`} className="text-cad font-medium hover:underline">
                {isAr ? 'عرض التقرير التقني الكامل ←' : 'View Full Technical Dossier →'}
              </Link>
              <Link href="/" className="text-ink-secondary hover:underline">
                {isAr ? 'الرئيسية' : 'Platform Home'}
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-danger-soft text-danger flex items-center gap-3">
              <XCircle className="w-5 h-5 shrink-0" />
              <div>
                <div className="font-semibold text-sm">
                  {isAr ? 'الشهادة غير موجودة' : 'Certificate Not Found'}
                </div>
                <div className="font-mono text-xs">{code}</div>
              </div>
            </div>
            <Link href="/factory" className="inline-block text-xs text-cad hover:underline">
              {isAr ? '→ العودة إلى بوابة المصنع والشهادات' : '← Return to Factory Certification Portal'}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
