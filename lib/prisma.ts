import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/app/generated/prisma/client";

const g = globalThis as unknown as {
  prisma?: PrismaClient;
  pgPool?: Pool;
};

export const prisma = (() => {
  if (g.prisma) return g.prisma;

  const url = process.env.DATABASE_URL;
  if (!url?.trim()) {
    throw new Error("DATABASE_URL が設定されていません");
  }

  const pool =
    g.pgPool ??
    new Pool({
      connectionString: url,
      max: Number(process.env.PG_POOL_MAX ?? 5),
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
  g.pgPool = pool;

  g.prisma = new PrismaClient({
    adapter: new PrismaPg(pool),
  });
  return g.prisma;
})();
