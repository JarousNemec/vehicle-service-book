import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { initializeDatabase } from './init';

const DATABASE_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'db', 'database.sqlite');

let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!db) {
    // Ensure database directory exists
    const dbDir = path.dirname(DATABASE_PATH);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    // Create database connection
    db = new Database(DATABASE_PATH);

    // Initialize schema
    initializeDatabase(db);

    console.log(`Database connected: ${DATABASE_PATH}`);
  }

  return db;
}

// Close database connection (useful for cleanup in production)
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    console.log('Database connection closed');
  }
}

// Export a default instance
export default getDatabase;
