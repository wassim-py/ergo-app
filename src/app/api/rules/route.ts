import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { DEFAULT_ERGONOMIC_RULES } from '@/lib/ergonomics/equations';

export const dynamic = 'force-dynamic';

export async function GET() {
  const profiles = await prisma.ergonomicRuleProfile.findMany({
    orderBy: { createdAt: 'asc' },
  });
  return NextResponse.json({ profiles, defaultRules: DEFAULT_ERGONOMIC_RULES });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const profile = await prisma.ergonomicRuleProfile.create({
      data: {
        name: String(body.name || 'Custom Ergonomic Rule Set').trim(),
        standardRef: String(body.standardRef || 'ISO 5970 / EN 1729 (Custom)'),
        rulesJson: JSON.stringify(body.rules ?? DEFAULT_ERGONOMIC_RULES),
        isDefault: false,
      },
    });
    return NextResponse.json({ profile }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
