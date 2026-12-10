import "server-only";
import { cache } from "react";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Returns a Prisma client for the current request.
 *
 * Cloudflare Workers doesn't allow a database connection opened during one
 * request to be reused by another, so there is no global client: each request
 * gets its own, connected through the `pg` driver (Prisma's default engine
 * can't run on Workers). React's `cache` reuses it within a single
 * server-component render.
 */
export const getDb = cache(() => {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    // Never hand a connection to a later request.
    maxUses: 1,
  });
  return new PrismaClient({ adapter });
});
