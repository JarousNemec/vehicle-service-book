import AdmZip from 'adm-zip';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { closeDatabase, getDatabase } from '../db';

const DATABASE_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'db', 'database.sqlite');
const UPLOADS_PATH = process.env.UPLOADS_PATH || path.join(process.cwd(), 'data', 'uploads');
const BACKUPS_PATH = process.env.BACKUPS_PATH || path.join(process.cwd(), 'data', 'backups');
const LAST_BACKUP_FILE = path.join(BACKUPS_PATH, '.last_backup');

function ensureBackupsDir(): void {
  if (!fs.existsSync(BACKUPS_PATH)) {
    fs.mkdirSync(BACKUPS_PATH, { recursive: true });
  }
}

function getLastBackupTimestamp(): number {
  if (!fs.existsSync(LAST_BACKUP_FILE)) return 0;
  try {
    return parseInt(fs.readFileSync(LAST_BACKUP_FILE, 'utf8').trim(), 10) || 0;
  } catch {
    return 0;
  }
}

function setLastBackupTimestamp(ts: number): void {
  ensureBackupsDir();
  fs.writeFileSync(LAST_BACKUP_FILE, String(ts), 'utf8');
}

export function shouldBackup(): boolean {
  const lastTs = getLastBackupTimestamp();
  if (lastTs === 0) return true;

  const lastDate = new Date(lastTs).toISOString();

  try {
    const db = getDatabase();
    const row = db.prepare(`
      SELECT MAX(ts) as max_ts FROM (
        SELECT MAX(updated_at) as ts FROM vehicles
        UNION ALL
        SELECT MAX(updated_at) as ts FROM service_records
        UNION ALL
        SELECT MAX(uploaded_at) as ts FROM files
        UNION ALL
        SELECT MAX(date) as ts FROM odometer_readings
      )
    `).get() as { max_ts: string | null };

    if (!row?.max_ts) return false;

    // Compare ISO strings — if DB has changes newer than last backup
    return row.max_ts > lastDate;
  } catch (err) {
    console.error('[Backup] shouldBackup error:', err);
    return false;
  }
}

export function createBackup(): string {
  ensureBackupsDir();

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const datePart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const zipName = `backup_${datePart}.zip`;
  const zipPath = path.join(BACKUPS_PATH, zipName);

  const zip = new AdmZip();

  // Add database file
  if (fs.existsSync(DATABASE_PATH)) {
    zip.addLocalFile(DATABASE_PATH, '', 'database.sqlite');
  }

  // Add uploads directory contents
  if (fs.existsSync(UPLOADS_PATH)) {
    const files = fs.readdirSync(UPLOADS_PATH);
    for (const file of files) {
      const filePath = path.join(UPLOADS_PATH, file);
      const stat = fs.statSync(filePath);
      if (stat.isFile()) {
        zip.addLocalFile(filePath, 'uploads/');
      }
    }
  }

  zip.writeZip(zipPath);
  setLastBackupTimestamp(Date.now());
  console.log(`[Backup] Created: ${zipPath}`);
  return zipPath;
}

export function createBackupBuffer(): Buffer {
  const zip = new AdmZip();

  if (fs.existsSync(DATABASE_PATH)) {
    zip.addLocalFile(DATABASE_PATH, '', 'database.sqlite');
  }

  if (fs.existsSync(UPLOADS_PATH)) {
    const files = fs.readdirSync(UPLOADS_PATH);
    for (const file of files) {
      const filePath = path.join(UPLOADS_PATH, file);
      const stat = fs.statSync(filePath);
      if (stat.isFile()) {
        zip.addLocalFile(filePath, 'uploads/');
      }
    }
  }

  return zip.toBuffer();
}

export function restoreBackup(zipBuffer: Buffer): void {
  const zip = new AdmZip(zipBuffer);
  const entries = zip.getEntries();

  // Validate: must contain database.sqlite
  const hasDb = entries.some(e => e.entryName === 'database.sqlite');
  if (!hasDb) {
    throw new Error('Neplatný archiv zálohy: chybí database.sqlite');
  }

  // Extract to temp dir
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vsb-restore-'));
  try {
    zip.extractAllTo(tmpDir, true);

    // Close DB connection
    closeDatabase();

    // Overwrite database
    const dbDir = path.dirname(DATABASE_PATH);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    fs.copyFileSync(path.join(tmpDir, 'database.sqlite'), DATABASE_PATH);

    // Sync uploads directory
    if (!fs.existsSync(UPLOADS_PATH)) {
      fs.mkdirSync(UPLOADS_PATH, { recursive: true });
    }

    const srcUploadsDir = path.join(tmpDir, 'uploads');

    // Remove files in uploads that are not in the backup
    const existingFiles = fs.existsSync(UPLOADS_PATH) ? fs.readdirSync(UPLOADS_PATH) : [];
    const backupFiles = fs.existsSync(srcUploadsDir) ? fs.readdirSync(srcUploadsDir) : [];
    const backupSet = new Set(backupFiles);

    for (const file of existingFiles) {
      if (!backupSet.has(file)) {
        fs.unlinkSync(path.join(UPLOADS_PATH, file));
      }
    }

    // Copy backup files to uploads
    for (const file of backupFiles) {
      fs.copyFileSync(path.join(srcUploadsDir, file), path.join(UPLOADS_PATH, file));
    }

    // Re-initialize database (runs migrations)
    getDatabase();
    console.log('[Backup] Restore completed successfully');
  } finally {
    // Clean up temp dir
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export function cleanOldBackups(keep = 6): void {
  if (!fs.existsSync(BACKUPS_PATH)) return;

  const backups = fs.readdirSync(BACKUPS_PATH)
    .filter(f => f.startsWith('backup_') && f.endsWith('.zip'))
    .map(f => ({
      name: f,
      mtime: fs.statSync(path.join(BACKUPS_PATH, f)).mtime.getTime(),
    }))
    .sort((a, b) => b.mtime - a.mtime);

  const toDelete = backups.slice(keep);
  for (const file of toDelete) {
    fs.unlinkSync(path.join(BACKUPS_PATH, file.name));
    console.log(`[Backup] Deleted old backup: ${file.name}`);
  }
}
