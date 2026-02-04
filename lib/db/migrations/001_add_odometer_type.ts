import Database from 'better-sqlite3';

export function migrateAddOdometerType(db: Database.Database): void {
  console.log('Running migration: Add odometer_type to vehicles');

  // Check if column exists
  const columns = db.pragma("table_info('vehicles')") as Array<{ name: string }>;
  const hasOdometerType = columns.some((col) => col.name === 'odometer_type');

  if (!hasOdometerType) {
    db.exec(`ALTER TABLE vehicles ADD COLUMN odometer_type TEXT DEFAULT 'km'`);
    console.log('Migration completed: odometer_type added');
  } else {
    console.log('Migration skipped: odometer_type already exists');
  }
}
