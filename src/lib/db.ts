import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";
import { dbConfig } from "./db-config";

type HyperdriveLike = { connectionString?: string };

function createClient(): PrismaClient {
  try {
    const { env } = getCloudflareContext();
    const hyperdrive = (env as { HYPERDRIVE?: HyperdriveLike }).HYPERDRIVE;
    if (hyperdrive?.connectionString) {
      // Hyperdrive pools connections to the origin database for us.
      return new PrismaClient({
        adapter: new PrismaMariaDb(dbConfig(hyperdrive.connectionString, false)),
      });
    }
  } catch {
    // Not running inside a Cloudflare Worker (local dev, CLI scripts, tests).
  }
  return new PrismaClient({ adapter: new PrismaMariaDb(dbConfig()) });
}

const globalForDb = globalThis as unknown as { db?: PrismaClient };

// Created lazily so a Worker does not open a DB connection before it is in a
// request context, and so CLI scripts that only import helpers still work.
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = (globalForDb.db ??= createClient());
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
