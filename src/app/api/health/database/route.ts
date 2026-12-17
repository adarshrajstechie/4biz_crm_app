import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SchemaCheck = {
  employees: string | null;
  leads: string | null;
  projects: string | null;
  tickets: string | null;
};

export async function GET() {
  try {
    const rows = await prisma.$queryRawUnsafe<SchemaCheck[]>(
      "SELECT to_regclass('public.employees')::text AS employees, to_regclass('public.leads')::text AS leads, to_regclass('public.projects')::text AS projects, to_regclass('public.tickets')::text AS tickets",
    );
    const schemaReady = !!rows[0] && Object.values(rows[0]).every(Boolean);

    if (!schemaReady) {
      return NextResponse.json(
        { ok: false, database: 'connected', schema: 'incomplete' },
        { status: 503 },
      );
    }

    return NextResponse.json({ ok: true, database: 'connected', schema: 'ready' });
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : 'UNKNOWN';
    console.error('CRM database health check failed', { code });
    return NextResponse.json(
      { ok: false, database: 'unavailable', schema: 'unknown' },
      { status: 503 },
    );
  }
}
