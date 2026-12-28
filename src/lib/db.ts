import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";
import { dbConfig } from "./db-config";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

export const db = globalForDb.db ?? new PrismaClient({ adapter: new PrismaMariaDb(dbConfig()) });
if (process.env.NODE_ENV !== "production") globalForDb.db = db;
