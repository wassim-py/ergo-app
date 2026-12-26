import { NextRequest, NextResponse } from 'next/server';
import { generateFurnitureDxf } from '@/lib/exporters/dxf-generator';
import type { ComputedDimensionsMm, FurnitureType } from '@/lib/ergonomics/equations';
import type { StructuralMaterialSpec } from '@/lib/ergonomics/materials';

export const dynamic = 'force-dynamic';

/**
 * Stateless instant DXF preview generator for the Quick Single-Student & Inclusive
 * Calculator (/calculator) so users can download AutoCAD .DXF without creating a cohort.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      furnitureType?: FurnitureType;
      dimensionsMm: ComputedDimensionsMm;
      standardRef?: string;
      cohortLabel?: string;
      materialSpec?: StructuralMaterialSpec;
    };

    if (!body?.dimensionsMm) {
      return NextResponse.json({ error: 'dimensionsMm required' }, { status: 400 });
    }

    const title = body.title || 'Qawam Quick Ergonomic Spec';
    const dxf = generateFurnitureDxf({
      title,
      furnitureType: body.furnitureType ?? 'SET',
      dimensionsMm: body.dimensionsMm,
      standardRef: body.standardRef ?? 'ISO 5970 / EN 1729-1/2 / UNESCO-UNICEF / ADA',
      cohortLabel: body.cohortLabel ?? 'Quick Calculator',
      materialSpec: body.materialSpec,
    });

    const safeSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
    return new NextResponse(dxf, {
      status: 200,
      headers: {
        'Content-Type': 'application/dxf',
        'Content-Disposition': `attachment; filename="${safeSlug || 'qawam-quick-spec'}.dxf"`,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
