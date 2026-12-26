import React from 'react';
import { prisma } from '@/lib/db';
import { ChairAssetView } from '@/components/surveys/ChairAssetView';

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
    <ChairAssetView
      assetCode={assetCode}
      asset={
        asset
          ? {
              assetCode: asset.assetCode,
              sizeLabel: asset.sizeLabel,
              colorHex: asset.colorHex,
              rowIndex: asset.rowIndex,
              colIndex: asset.colIndex,
              cohortId: asset.design.cohortId,
              cohortName: asset.design.cohort.name,
              cohortNameAr: asset.design.cohort.nameAr,
              schoolName: asset.design.cohort.schoolName,
            }
          : null
      }
    />
  );
}
