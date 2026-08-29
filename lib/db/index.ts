import fs from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL ?? "./data/app.db";

declare global {
  // eslint-disable-next-line no-var
  var __sqliteClient: Database.Database | undefined;
}

function createClient(): Database.Database {
  const dbDir = path.dirname(path.resolve(databaseUrl));
  if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
  const client = new Database(databaseUrl);
  client.pragma("journal_mode = WAL");
  client.pragma("foreign_keys = ON");
  return client;
}

// Reuse a single connection across Next.js dev HMR reloads and server actions.
const client = globalThis.__sqliteClient ?? createClient();
if (process.env.NODE_ENV !== "production") globalThis.__sqliteClient = client;

export const db = drizzle(client, { schema });

/** Used by the standalone migration runner (lib/db/migrate.ts), which needs the raw drizzle handle. */
export function createDb() {
  return db;
}
