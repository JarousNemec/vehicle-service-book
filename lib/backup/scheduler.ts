import cron from 'node-cron';
import { shouldBackup, createBackup, cleanOldBackups } from './backup';

async function runBackupIfNeeded(): Promise<void> {
  try {
    if (shouldBackup()) {
      console.log('[Backup] Changes detected, creating backup...');
      const zipPath = createBackup();
      cleanOldBackups(6);
      console.log(`[Backup] Backup saved: ${zipPath}`);
    } else {
      console.log('[Backup] No changes since last backup, skipping.');
    }
  } catch (err) {
    console.error('[Backup] Error during backup:', err);
  }
}

export function startBackupScheduler(): void {
  console.log('[Backup] Backup scheduler started.');

  // Run immediately on startup to catch missed backups
  runBackupIfNeeded();

  // Schedule: 1st of each month at 02:00
  cron.schedule('0 2 1 * *', () => {
    console.log('[Backup] Scheduled backup triggered.');
    runBackupIfNeeded();
  });
}
