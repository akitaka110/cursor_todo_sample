import path from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/app/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function sqliteFilePath(): string {
  const url = process.env.DATABASE_URL ?? "file:./dev.db";
  if (url.startsWith("file:")) {
    const p = url.slice("file:".length);
    return path.isAbsolute(p)
      ? p
      : path.join(/* turbopackIgnore: true */ process.cwd(), p);
  }
  return path.join(/* turbopackIgnore: true */ process.cwd(), url);
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: sqliteFilePath() }),
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
