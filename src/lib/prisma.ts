import { PrismaClient } from '@prisma/client';

// Reuse one client across hot reloads in development.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  // Longer than Prisma's 5 s default: a cold Neon database or a distant client
  // (e.g. seeding from a laptop) can push a receipt transaction past 5 s.
  new PrismaClient({ transactionOptions: { maxWait: 10_000, timeout: 20_000 } });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
