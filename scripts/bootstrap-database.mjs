import { spawnSync } from 'node:child_process';

if (process.env.PRISMA_BOOTSTRAP_DATABASE !== 'true') {
  console.log('Skipping one-time Prisma database bootstrap (PRISMA_BOOTSTRAP_DATABASE is not true).');
  process.exit(0);
}

if (process.env.VERCEL_ENV !== 'production') {
  throw new Error('The one-time database bootstrap is restricted to the Vercel production environment.');
}

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DIRECT_URL or DATABASE_URL is required to bootstrap the database.');
}

let databaseUrl;
try {
  databaseUrl = new URL(connectionString);
} catch {
  throw new Error('The configured Prisma database URL is invalid.');
}

if (!databaseUrl.hostname.endsWith('.pooler.supabase.com')) {
  throw new Error('Refusing to bootstrap: the production Prisma URL is not a Supabase pooler host.');
}

console.log('Applying the Prisma schema to the configured Supabase PostgreSQL database.');
console.log('No data-loss override is enabled; Prisma will stop if it detects destructive changes.');

const executable = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const result = spawnSync(
  executable,
  ['prisma', 'db', 'push', '--schema', 'prisma/schema.prisma'],
  { stdio: 'inherit', env: process.env },
);

if (result.error) throw result.error;
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log('Prisma database schema bootstrap completed successfully.');
