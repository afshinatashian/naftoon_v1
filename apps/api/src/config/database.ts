import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

/**
 * Prisma client singleton.
 * Ensures only one PrismaClient instance is created per process,
 * avoiding connection pool exhaustion during development hot-reloads.
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development'
      ? ['query', 'error', 'warn']
      : ['error'],
  });

globalForPrisma.prisma = prisma;
