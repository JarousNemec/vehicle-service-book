import Database from 'better-sqlite3';
import { migrateAddOdometerType } from './migrations/001_add_odometer_type';
import { migrateAddCoverPhotoId } from './migrations/002_add_cover_photo_id';
import { migrateAddOdometerReadings } from './migrations/003_add_odometer_readings';

export function initializeDatabase(db: Database.Database): void {
  // Enable foreign keys
  db.pragma('foreign_keys = ON');

  // Create vehicles table
  db.exec(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      notes TEXT,
      odometer_type TEXT DEFAULT 'km' CHECK(odometer_type IN ('km', 'mth')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create service_records table
  db.exec(`
    CREATE TABLE IF NOT EXISTS service_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      date DATE NOT NULL,
      odometer INTEGER,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
    )
  `);

  // Create files table
  db.exec(`
    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size INTEGER NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      file_category TEXT,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create index for files entity lookup
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_files_entity
    ON files(entity_type, entity_id)
  `);

  // Create service_parts table
  db.exec(`
    CREATE TABLE IF NOT EXISTS service_parts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service_record_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      quantity TEXT,
      notes TEXT,
      FOREIGN KEY (service_record_id) REFERENCES service_records(id) ON DELETE CASCADE
    )
  `);

  // Create trigger for vehicles updated_at
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS update_vehicles_timestamp
    AFTER UPDATE ON vehicles
    BEGIN
      UPDATE vehicles SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END
  `);

  // Create trigger for service_records updated_at
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS update_service_records_timestamp
    AFTER UPDATE ON service_records
    BEGIN
      UPDATE service_records SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END
  `);

  // Run migrations
  migrateAddOdometerType(db);
  migrateAddCoverPhotoId(db);
  migrateAddOdometerReadings(db);

  console.log('Database initialized successfully');
}
