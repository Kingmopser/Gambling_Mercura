import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Local development uses the SQLite file via better-sqlite3.
 * On Vercel, DATABASE_URL points at a Turso/libSQL database (libsql://…) and
 * TURSO_AUTH_TOKEN authenticates; the libsql adapter is used instead.
 */
function createClient() {
  const url = process.env.DATABASE_URL ?? "file:./dev.db";
  const remote = url.startsWith("libsql://") || url.startsWith("https://") || url.startsWith("wss://");
  const adapter = remote
    ? new PrismaLibSql({ url, authToken: process.env.TURSO_AUTH_TOKEN })
    : new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
