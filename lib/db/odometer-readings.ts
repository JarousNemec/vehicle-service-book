import { getDatabase } from './index';
import type { OdometerReading, CreateOdometerReadingRequest } from '@/lib/types';

export function getOdometerReadings(vehicleId: number): OdometerReading[] {
  const db = getDatabase();
  return db
    .prepare(
      'SELECT * FROM odometer_readings WHERE vehicle_id = ? ORDER BY date ASC, created_at ASC'
    )
    .all(vehicleId) as OdometerReading[];
}

export function createOdometerReading(
  vehicleId: number,
  data: CreateOdometerReadingRequest
): OdometerReading {
  const db = getDatabase();
  const result = db
    .prepare(
      'INSERT INTO odometer_readings (vehicle_id, date, value, notes) VALUES (?, ?, ?, ?)'
    )
    .run(vehicleId, data.date, data.value, data.notes ?? null);

  return db
    .prepare('SELECT * FROM odometer_readings WHERE id = ?')
    .get(result.lastInsertRowid) as OdometerReading;
}

export function getOdometerReadingById(id: number): OdometerReading | undefined {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM odometer_readings WHERE id = ?')
    .get(id) as OdometerReading | undefined;
}

export function updateOdometerReading(
  id: number,
  data: { date?: string; value?: number; notes?: string | null }
): OdometerReading | undefined {
  const db = getDatabase();
  const fields: string[] = [];
  const values: unknown[] = [];

  if (data.date !== undefined) { fields.push('date = ?'); values.push(data.date); }
  if (data.value !== undefined) { fields.push('value = ?'); values.push(data.value); }
  if (data.notes !== undefined) { fields.push('notes = ?'); values.push(data.notes); }

  if (fields.length === 0) return getOdometerReadingById(id);

  values.push(id);
  db.prepare(`UPDATE odometer_readings SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getOdometerReadingById(id);
}

export function deleteOdometerReading(id: number): boolean {
  const db = getDatabase();
  const result = db
    .prepare('DELETE FROM odometer_readings WHERE id = ?')
    .run(id);
  return result.changes > 0;
}
