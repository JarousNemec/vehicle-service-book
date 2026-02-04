import { getDatabase } from './index';
import { deleteServicePartsByRecordId } from './service-parts';
import { createUpdateBuilder, addUpdateField, executeUpdate } from './db-helpers';
import type { ServiceRecord, ServiceRecordWithRelations, ServiceRecordSummary, CreateServiceRecordRequest, UpdateServiceRecordRequest } from '../types';

export function getServiceRecordsByVehicleId(vehicleId: number): ServiceRecordSummary[] {
  const db = getDatabase();

  const records = db.prepare(`
    SELECT
      sr.*,
      COUNT(f.id) as photo_count
    FROM service_records sr
    LEFT JOIN files f ON f.entity_type = 'service_record' AND f.entity_id = sr.id AND f.file_category = 'photo'
    WHERE sr.vehicle_id = ?
    GROUP BY sr.id
    ORDER BY sr.date DESC
  `).all(vehicleId) as ServiceRecordSummary[];

  return records;
}

export function getServiceRecordById(id: number): ServiceRecordWithRelations | null {
  const db = getDatabase();

  const record = db.prepare(`
    SELECT * FROM service_records WHERE id = ?
  `).get(id) as ServiceRecord | undefined;

  if (!record) {
    return null;
  }

  // Get photos
  const photos = db.prepare(`
    SELECT * FROM files
    WHERE entity_type = 'service_record' AND entity_id = ? AND file_category = 'photo'
    ORDER BY uploaded_at DESC
  `).all(id);

  // Get vehicle info
  const vehicle = db.prepare(`
    SELECT * FROM vehicles WHERE id = ?
  `).get(record.vehicle_id);

  // Get parts
  const parts = db.prepare(`
    SELECT * FROM service_parts
    WHERE service_record_id = ?
    ORDER BY id ASC
  `).all(id);

  return {
    ...record,
    photos,
    vehicle,
    parts,
  } as ServiceRecordWithRelations;
}

export function createServiceRecord(vehicleId: number, data: CreateServiceRecordRequest): ServiceRecord {
  const db = getDatabase();

  const result = db.prepare(`
    INSERT INTO service_records (vehicle_id, date, odometer, notes)
    VALUES (?, ?, ?, ?)
  `).run(vehicleId, data.date, data.odometer || null, data.notes || null);

  const record = db.prepare(`
    SELECT * FROM service_records WHERE id = ?
  `).get(result.lastInsertRowid) as ServiceRecord;

  return record;
}

export function updateServiceRecord(id: number, data: UpdateServiceRecordRequest): ServiceRecord | null {
  const db = getDatabase();

  const builder = createUpdateBuilder();
  addUpdateField(builder, 'date', data.date);
  addUpdateField(builder, 'odometer', data.odometer, (val) => val || null);
  addUpdateField(builder, 'notes', data.notes, (val) => val || null);

  if (builder.updates.length === 0) {
    return getServiceRecordById(id);
  }

  executeUpdate(db, 'service_records', builder, id);

  return getServiceRecordById(id);
}

export function deleteServiceRecord(id: number): boolean {
  const db = getDatabase();

  // Delete associated parts first (CASCADE should handle this, but being explicit)
  deleteServicePartsByRecordId(id);

  const result = db.prepare(`
    DELETE FROM service_records WHERE id = ?
  `).run(id);

  return result.changes > 0;
}

export function serviceRecordExists(id: number): boolean {
  const db = getDatabase();

  const result = db.prepare(`
    SELECT COUNT(*) as count FROM service_records WHERE id = ?
  `).get(id) as { count: number };

  return result.count > 0;
}
