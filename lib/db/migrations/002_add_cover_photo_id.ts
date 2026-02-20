import Database from 'better-sqlite3';

export function migrateAddCoverPhotoId(db: Database.Database): void {
  console.log('Running migration: Add cover_photo_id to vehicles');

  const columns = db.pragma("table_info('vehicles')") as Array<{ name: string }>;
  const hasCoverPhotoId = columns.some((col) => col.name === 'cover_photo_id');

  if (!hasCoverPhotoId) {
    db.exec(`ALTER TABLE vehicles ADD COLUMN cover_photo_id INTEGER`);
    console.log('Migration completed: cover_photo_id added');
  } else {
    console.log('Migration skipped: cover_photo_id already exists');
  }
}
