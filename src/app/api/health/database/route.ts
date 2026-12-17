import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Use the same Prisma model-query path as the CRM APIs instead of raw SQL.
    await Promise.all([
      prisma.employees.count(),
      prisma.leads.count(),
      prisma.projects.count(),
      prisma.tickets.count(),
    ]);

    return NextResponse.json({ ok: true, database: 'connected', schema: 'ready' });
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : 'UNKNOWN';
    console.error('CRM database health check failed', { code });
    return NextResponse.json(
      { ok: false, database: 'unavailable', schema: 'unknown', code },
      { status: 503 },
    );
  }
}
