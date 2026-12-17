import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type PrismaDiagnostic = {
  code?: unknown;
  message?: unknown;
  meta?: {
    driverAdapterError?: {
      code?: unknown;
      message?: unknown;
      cause?: { code?: unknown; message?: unknown };
    };
  };
};

function safeDiagnostic(error: unknown) {
  const diagnostic = error as PrismaDiagnostic | null;
  const adapter = diagnostic?.meta?.driverAdapterError;
  const cause = adapter?.cause;
  const message = String(cause?.message ?? adapter?.message ?? diagnostic?.message ?? 'Unknown database error');
  return {
    prismaCode: typeof diagnostic?.code === 'string' ? diagnostic.code : 'UNKNOWN',
    adapterCode: typeof (cause?.code ?? adapter?.code) === 'string' ? String(cause?.code ?? adapter?.code) : undefined,
    adapterMessage: message
      .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, '[database-url-redacted]')
      .slice(0, 240),
  };
}

export async function GET(request: NextRequest) {
  const diagnosticMode = request.nextUrl.searchParams.get('diagnostic') === '1';

  try {
    await Promise.all([
      prisma.employees.count(),
      prisma.leads.count(),
      prisma.projects.count(),
      prisma.tickets.count(),
    ]);

    return NextResponse.json({ ok: true, database: 'connected', schema: 'ready' });
  } catch (error) {
    const diagnostic = safeDiagnostic(error);
    console.error('CRM database health check failed', diagnostic);
    return NextResponse.json(
      {
        ok: false,
        database: 'unavailable',
        schema: 'unknown',
        ...(diagnosticMode ? { diagnostic } : { code: diagnostic.prismaCode }),
      },
      { status: diagnosticMode ? 200 : 503 },
    );
  }
}
