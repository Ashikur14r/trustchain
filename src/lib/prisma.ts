import { PrismaClient } from '@prisma/client';

/**
 * Resolve DATABASE_URL directly, or synthesize a PostgreSQL connection URL
 * from discrete DB_HOST / DB_PORT / DB_DATABASE / DB_USERNAME / DB_PASSWORD vars
 * (e.g. Render/Supabase deployments migrated from Laravel).
 */
export function resolveDatabaseUrl(): string | undefined {
  if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0) {
    return process.env.DATABASE_URL.trim();
  }

  const host = process.env.DB_HOST?.trim();
  const user = process.env.DB_USERNAME?.trim();
  const password = process.env.DB_PASSWORD ?? '';
  const database = process.env.DB_DATABASE?.trim();
  const port = process.env.DB_PORT?.trim() || '5432';
  const sslmode = process.env.DB_SSLMODE?.trim() || 'require';

  if (host && user && database) {
    const encodedUser = encodeURIComponent(user);
    const encodedPass = encodeURIComponent(password);
    const url = `postgresql://${encodedUser}:${encodedPass}@${host}:${port}/${encodeURIComponent(database)}?sslmode=${encodeURIComponent(sslmode)}`;
    process.env.DATABASE_URL = url;
    return url;
  }

  return undefined;
}

const resolvedUrl = resolveDatabaseUrl();

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : {}),
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
