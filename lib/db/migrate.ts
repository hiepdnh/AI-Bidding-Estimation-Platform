import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import { createDb } from './index';

async function main() {
  const db = createDb();
  migrate(db, { migrationsFolder: './drizzle' });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
