/**
 * Converts common Prisma/PostgreSQL failures into actionable messages without
 * returning SQL, connection strings, or database internals to the browser.
 */
export function databaseWriteErrorMessage(error: unknown, fallback: string): string {
  const candidate = error as { code?: unknown; message?: unknown; cause?: unknown } | null;
  const code = typeof candidate?.code === 'string' ? candidate.code : '';
  const message = typeof candidate?.message === 'string' ? candidate.message : '';
  const causeMessage =
    candidate?.cause && typeof candidate.cause === 'object' && 'message' in candidate.cause
      ? String((candidate.cause as { message?: unknown }).message ?? '')
      : '';
  const combined = `${message} ${causeMessage}`.toLowerCase();

  if (code === 'P2002') return 'A record with the same unique value already exists.';
  if (code === 'P2003') return 'A linked record is invalid. Check the selected user, client or parent record.';
  if (
    code === 'P2021' ||
    code === 'P2022' ||
    /relation .* does not exist|column .* does not exist|undefined table|undefined column/.test(combined)
  ) {
    return 'The CRM database schema is incomplete. Apply the Prisma schema and CRM database migrations before using this feature.';
  }
  if (/database_url must be configured/.test(combined)) {
    return 'The CRM database connection is not configured. Set DATABASE_URL on the running application.';
  }
  if (
    ['P1000', 'P1001', 'P1002', 'P1017'].includes(code) ||
    /can't reach database server|connection refused|password authentication failed|authentication failed|connection terminated|econnreset|etimedout|enotfound/.test(combined) ||
    /^P10/.test(code)
  ) {
    return 'The CRM database is unreachable or the connection settings are incorrect. Check the Vercel DATABASE_URL and Supabase pooler credentials.';
  }

  return fallback;
}
