import { getDatabase } from './index';
import { createUpdateBuilder, addUpdateField, executeUpdate } from './db-helpers';
import type { ServicePart, CreateServicePartRequest, UpdateServicePartRequest } from '../types';

export function getServicePartsByRecordId(serviceRecordId: number): ServicePart[] {
  const db = getDatabase();
  return db.prepare(`
    SELECT * FROM service_parts
    WHERE service_record_id = ?
    ORDER BY id ASC
  `).all(serviceRecordId) as ServicePart[];
}

export function createServicePart(serviceRecordId: number, data: CreateServicePartRequest): ServicePart {
  const db = getDatabase();
  const result = db.prepare(`
    INSERT INTO service_parts (service_record_id, name, quantity, notes)
    VALUES (?, ?, ?, ?)
  `).run(serviceRecordId, data.name, data.quantity || null, data.notes || null);

  return db.prepare(`
    SELECT * FROM service_parts WHERE id = ?
  `).get(result.lastInsertRowid) as ServicePart;
}

export function updateServicePart(id: number, data: UpdateServicePartRequest): ServicePart | null {
  const db = getDatabase();

  const builder = createUpdateBuilder();
  addUpdateField(builder, 'name', data.name);
  addUpdateField(builder, 'quantity', data.quantity, (val) => val || null);
  addUpdateField(builder, 'notes', data.notes, (val) => val || null);

  if (builder.updates.length === 0) return getServicePartById(id);

  executeUpdate(db, 'service_parts', builder, id);
  return getServicePartById(id);
}

export function deleteServicePart(id: number): boolean {
  const db = getDatabase();
  const result = db.prepare(`DELETE FROM service_parts WHERE id = ?`).run(id);
  return result.changes > 0;
}

export function deleteServicePartsByRecordId(serviceRecordId: number): void {
  const db = getDatabase();
  db.prepare(`DELETE FROM service_parts WHERE service_record_id = ?`).run(serviceRecordId);
}

function getServicePartById(id: number): ServicePart | null {
  const db = getDatabase();
  return db.prepare(`SELECT * FROM service_parts WHERE id = ?`).get(id) as ServicePart | null;
}
