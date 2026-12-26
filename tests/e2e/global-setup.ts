import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

/**
 * Prepares the dedicated e2e database: creates it if missing, applies migrations,
 * empties every table and loads the demo seed, so each run starts from the same data.
 */
export default async function setup() {
  const url = new URL(
    process.env.E2E_DATABASE_URL ??
      'postgresql://nexora:nexora@localhost:5432/nexora_e2e?schema=public',
  );
  const dbName = url.pathname.slice(1);
  // Guard: never truncate a database that is not clearly a throwaway e2e one.
  if (!/^[a-z0-9_]*e2e[a-z0-9_]*$/i.test(dbName))
    throw new Error(`Refusing to reset "${dbName}": e2e database names must contain "e2e".`);

  const admin = new URL(url);
  admin.pathname = '/postgres';
  const server = new PrismaClient({ datasourceUrl: admin.toString() });
  try {
    const rows = await server.$queryRaw<
      unknown[]
    >`SELECT 1 FROM pg_database WHERE datname = ${dbName}`;
    if (rows.length === 0) await server.$executeRawUnsafe(`CREATE DATABASE "${dbName}"`);
  } finally {
    await server.$disconnect();
  }

  const env = { ...process.env, DATABASE_URL: url.toString(), PRISMA_HIDE_UPDATE_MESSAGE: '1' };
  execSync('node_modules/.bin/prisma migrate deploy', { env, stdio: 'ignore' });

  const db = new PrismaClient({ datasourceUrl: url.toString() });
  try {
    const tables = await db.$queryRaw<{ tablename: string }[]>`
      SELECT tablename FROM pg_tables
      WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
    if (tables.length)
      await db.$executeRawUnsafe(
        `TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`,
      );
  } finally {
    await db.$disconnect();
  }

  execSync('node_modules/.bin/tsx prisma/seed.ts', { env, stdio: 'ignore' });
}
