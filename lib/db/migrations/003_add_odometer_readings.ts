import Database from 'better-sqlite3';

export function migrateAddOdometerReadings(db: Database.Database): void {
  console.log('Running migration: Add odometer_readings table');

  const tables = db.prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='odometer_readings'"
  ).all();

  if (tables.length === 0) {
    db.exec(`
      CREATE TABLE odometer_readings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_id INTEGER NOT NULL,
        date DATE NOT NULL,
        value INTEGER NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
      )
    `);

    db.exec(`
      CREATE INDEX idx_odometer_readings_vehicle
      ON odometer_readings(vehicle_id, date)
    `);

    console.log('Migration completed: odometer_readings table created');
  } else {
    console.log('Migration skipped: odometer_readings table already exists');
  }
}
