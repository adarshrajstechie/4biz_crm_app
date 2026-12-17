import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL must be configured before the CRM database is accessed.');
  }

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
}

function getPrismaClient() {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;
  const client = createPrismaClient();
  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = client;
  return client;
}

/*
 * Keep Prisma initialization lazy. Next.js imports route modules while collecting
 * build metadata; the database URL is only required when a request actually uses
 * the database. The proxy preserves the normal PrismaClient API and type surface.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    if (property === 'then') return undefined;
    const client = getPrismaClient();
    const value = Reflect.get(client, property, client);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});
