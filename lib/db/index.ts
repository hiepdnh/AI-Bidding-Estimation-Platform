import fs from 'node:fs';
import path from 'node:path';

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { sql } from 'drizzle-orm';

import { healthChecks } from './schema';

const databaseUrl = process.env.DATABASE_URL ?? './data/app.db';
const dbDir = path.dirname(path.resolve(databaseUrl));

function ensureDbDir() { if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true }); }

export function createDb() {
  ensureDbDir();
  const client = new Database(databaseUrl);
  client.pragma('journal_mode = WAL');
  return drizzle(client);
}

export async function getDbHealthStatus() {
  try {
    const db = createDb();
    db.run(sql`create table if not exists health_check (id integer primary key autoincrement, status text not null default 'ok', checked_at integer not null default (unixepoch()))`);
    const rows = db.select({ count: sql<number>`count(*)` }).from(healthChecks).all();
    return { databaseUrl, connected: true, rowCount: Number(rows[0]?.count ?? 0) };
  } catch {
    return { databaseUrl, connected: false, rowCount: 0 };
  }
}
