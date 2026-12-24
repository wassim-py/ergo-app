import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { generateFurnitureDxf } from '@/lib/exporters/dxf-generator';
import type { ComputedDimensionsMm, FurnitureType } from '@/lib/ergonomics/equations';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const design = await prisma.furnitureDesign.findUnique({
    where: { id: params.id },
    include: { cohort: true, ruleProfile: true },
  });

  if (!design) {
    return NextResponse.json({ error: 'Design not found' }, { status: 404 });
  }

  const parsed = JSON.parse(design.dimensionsJson) as { primary: ComputedDimensionsMm };
  const dxf = generateFurnitureDxf({
    title: design.title,
    furnitureType: design.furnitureType as FurnitureType,
    dimensionsMm: parsed.primary,
    standardRef: design.ruleProfile?.standardRef ?? 'ISO 5970 / EN 1729-1',
    cohortLabel: `${design.cohort.wilayaName} ${design.cohort.classroomLabel}`,
  });

  const safeSlug = design.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
  return new NextResponse(dxf, {
    status: 200,
    headers: {
      'Content-Type': 'application/dxf',
      'Content-Disposition': `attachment; filename="${safeSlug || 'ergo-spec'}.dxf"`,
    },
  });
}
