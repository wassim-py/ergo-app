import React from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, XCircle } from 'lucide-react';
import { prisma } from '@/lib/db';
import { BRAND_CONFIG } from '@/config/brand';
import { BrandLogo } from '@/components/brand/BrandLogo';

export const dynamic = 'force-dynamic';

export default async function VerifyCertificatePage({
  params,
}: {
  params: { certCode: string };
}) {
  const code = decodeURIComponent(params.certCode);
  const cert = await prisma.complianceCertificate.findUnique({
    where: { certCode: code },
    include: {
      design: {
        include: { cohort: true },
      },
    },
  });

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-xl border border-hairline bg-surface p-7 space-y-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between border-b border-hairline pb-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" variant="badge" />
            <div>
              <div className="font-display font-bold text-base flex items-center gap-1.5">
                <span>{BRAND_CONFIG.name.en}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-signal-graphic inline-block" aria-hidden="true" />
                <span>{BRAND_CONFIG.name.ar}</span>
              </div>
              <div className="text-[11px] font-mono text-ink-muted">{BRAND_CONFIG.standardsBadge}</div>
            </div>
          </div>
          <Award className="w-5 h-5 text-ergo" />
        </div>

        {cert ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-ergo-soft text-ergo flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div>
                <div className="font-semibold text-sm">
                  Valid Ergonomic Compliance Certificate / شهادة مطابقة سارية
                </div>
                <div className="font-mono text-xs">{cert.certCode}</div>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-subtle">
                <dt className="text-ink-muted">Issued To Factory</dt>
                <dd className="font-semibold mt-0.5">{cert.issuedToFactory}</dd>
              </div>
              <div className="p-3 rounded-lg bg-subtle">
                <dt className="text-ink-muted">Target Cohort</dt>
                <dd className="font-semibold mt-0.5">
                  {cert.design.cohort.wilayaName} · {cert.design.cohort.classroomLabel}
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-subtle">
                <dt className="text-ink-muted">Accommodation Rate</dt>
                <dd className="font-mono font-bold text-ergo mt-0.5">
                  {cert.design.accommodationRate}%
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-subtle">
                <dt className="text-ink-muted">Issue Date</dt>
                <dd className="font-mono mt-0.5">
                  {new Date(cert.issuedAt).toLocaleDateString('en-GB')}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs">
              <Link href={`/reports/${cert.designId}`} className="text-cad font-medium hover:underline">
                View Full Technical Dossier →
              </Link>
              <Link href="/" className="text-ink-secondary hover:underline">
                Platform Home
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-danger-soft text-danger flex items-center gap-3">
              <XCircle className="w-5 h-5 shrink-0" />
              <div>
                <div className="font-semibold text-sm">Certificate Not Found</div>
                <div className="font-mono text-xs">{code}</div>
              </div>
            </div>
            <Link href="/factory" className="inline-block text-xs text-cad hover:underline">
              ← Return to Factory Certification Portal
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
