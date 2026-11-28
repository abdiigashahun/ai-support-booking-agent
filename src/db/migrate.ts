import { config as loadEnv } from 'dotenv';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';

loadEnv({ path: '.env.local', override: false });
loadEnv({ path: '.env', override: false });

async function runMigrations() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set.');
  }

  const sql = neon(url);
  const db = drizzle(sql);
  console.log('Applying Drizzle migrations...');
  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('Migrations applied successfully.');
}

runMigrations()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Migration failed:', error instanceof Error ? error.message : 'Unknown error');
    process.exit(1);
  });
