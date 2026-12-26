import React from 'react';
import { prisma } from '@/lib/db';
import type { Stage } from '@/lib/anthropometry/validation';
import { VerifyCertificateView } from '@/components/verify/VerifyCertificateView';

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
    <VerifyCertificateView
      code={code}
      cert={
        cert
          ? {
              certCode: cert.certCode,
              issuedToFactory: cert.issuedToFactory,
              issuedAtIso: cert.issuedAt.toISOString(),
              standards: (JSON.parse(cert.standardsJson || '[]') as string[]) || [],
              designId: cert.designId,
              accommodationRate: cert.design.accommodationRate,
              wilayaName: cert.design.cohort.wilayaName,
              classroomLabel: cert.design.cohort.classroomLabel,
              stage: (cert.design.cohort.stage as Stage) || 'PRIMARY',
            }
          : null
      }
    />
  );
}
