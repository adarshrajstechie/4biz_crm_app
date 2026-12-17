import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getPoolMax() {
  const configured = Number(process.env.PRISMA_POOL_MAX ?? 3);
  if (!Number.isInteger(configured) || configured < 1) return 3;
  return Math.min(configured, 10);
}

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL must be configured to connect to the CRM database.');
  }

  let databaseUrl: URL;
  try {
    databaseUrl = new URL(connectionString);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.');
  }

  if (!['postgres:', 'postgresql:'].includes(databaseUrl.protocol)) {
    throw new Error('DATABASE_URL must use the PostgreSQL protocol.');
  }

  if (
    process.env.VERCEL_ENV === 'production' &&
    ['localhost', '127.0.0.1', '::1'].includes(databaseUrl.hostname)
  ) {
    throw new Error('Production DATABASE_URL points to localhost. Configure the hosted PostgreSQL connection in Vercel.');
  }

  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      max: getPoolMax(),
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 30_000,
    }),
  });
}

/**
 * Reuse one Prisma client and one bounded pg pool per warm serverless instance.
 * The application URL should use Supabase's transaction pooler on Vercel.
 */
function getPrismaClient() {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getPrismaClient();
    const value = Reflect.get(client, property, client);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});
