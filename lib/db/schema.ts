import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const healthChecks = sqliteTable('health_check', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  status: text('status').notNull().default('ok'),
  checkedAt: integer('checked_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});
