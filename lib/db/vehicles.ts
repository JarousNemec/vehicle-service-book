import { getDatabase } from './index';
import { createUpdateBuilder, addUpdateField, executeUpdate } from './db-helpers';
import type { Vehicle, VehicleFile, VehicleWithRelations, CreateVehicleRequest, UpdateVehicleRequest } from '../types';

export function getAllVehicles(): VehicleWithRelations[] {
  const db = getDatabase();

  const vehicles = db.prepare(`
    SELECT
      v.*,
      COUNT(DISTINCT CASE WHEN f.file_category = 'photo' THEN f.id END) as photo_count,
      COUNT(DISTINCT sr.id) as service_count
    FROM vehicles v
    LEFT JOIN files f ON f.entity_type = 'vehicle' AND f.entity_id = v.id
    LEFT JOIN service_records sr ON sr.vehicle_id = v.id
    GROUP BY v.id
    ORDER BY v.name ASC
  `).all() as VehicleWithRelations[];

  const getFileById = db.prepare(`SELECT * FROM files WHERE id = ?`);
  const getLatestPhoto = db.prepare(`
    SELECT * FROM files
    WHERE entity_type = 'vehicle' AND entity_id = ? AND file_category = 'photo'
    ORDER BY uploaded_at DESC
    LIMIT 1
  `);

  return vehicles.map((vehicle) => {
    let cover_photo: VehicleFile | null = null;
    if (vehicle.cover_photo_id) {
      cover_photo = (getFileById.get(vehicle.cover_photo_id) as VehicleFile | undefined) ?? null;
    }
    if (!cover_photo) {
      cover_photo = (getLatestPhoto.get(vehicle.id) as VehicleFile | undefined) ?? null;
    }
    return { ...vehicle, cover_photo };
  });
}

export function setCoverPhoto(vehicleId: number, fileId: number | null): void {
  const db = getDatabase();
  db.prepare(`UPDATE vehicles SET cover_photo_id = ? WHERE id = ?`).run(fileId, vehicleId);
}

export function getVehicleById(id: number): VehicleWithRelations | null {
  const db = getDatabase();

  const vehicle = db.prepare(`
    SELECT * FROM vehicles WHERE id = ?
  `).get(id) as Vehicle | undefined;

  if (!vehicle) {
    return null;
  }

  // Get photos
  const photos = db.prepare(`
    SELECT * FROM files
    WHERE entity_type = 'vehicle' AND entity_id = ? AND file_category = 'photo'
    ORDER BY uploaded_at DESC
  `).all(id);

  // Get documents
  const documents = db.prepare(`
    SELECT * FROM files
    WHERE entity_type = 'vehicle' AND entity_id = ? AND file_category = 'document'
    ORDER BY uploaded_at DESC
  `).all(id);

  // Get service records summary
  const serviceRecords = db.prepare(`
    SELECT
      sr.*,
      COUNT(f.id) as photo_count
    FROM service_records sr
    LEFT JOIN files f ON f.entity_type = 'service_record' AND f.entity_id = sr.id AND f.file_category = 'photo'
    WHERE sr.vehicle_id = ?
    GROUP BY sr.id
    ORDER BY sr.date DESC
  `).all(id);

  return {
    ...vehicle,
    photos,
    documents,
    service_records: serviceRecords,
  } as VehicleWithRelations;
}

export function createVehicle(data: CreateVehicleRequest): Vehicle {
  const db = getDatabase();

  const result = db.prepare(`
    INSERT INTO vehicles (name, notes, odometer_type)
    VALUES (?, ?, ?)
  `).run(data.name, data.notes || null, data.odometer_type || 'km');

  const vehicle = db.prepare(`
    SELECT * FROM vehicles WHERE id = ?
  `).get(result.lastInsertRowid) as Vehicle;

  return vehicle;
}

export function updateVehicle(id: number, data: UpdateVehicleRequest): Vehicle | null {
  const db = getDatabase();

  const builder = createUpdateBuilder();
  addUpdateField(builder, 'name', data.name);
  addUpdateField(builder, 'notes', data.notes, (val) => val || null);
  addUpdateField(builder, 'odometer_type', data.odometer_type);

  if (builder.updates.length === 0) {
    return getVehicleById(id);
  }

  executeUpdate(db, 'vehicles', builder, id);

  return getVehicleById(id);
}

export function deleteVehicle(id: number): boolean {
  const db = getDatabase();

  const result = db.prepare(`
    DELETE FROM vehicles WHERE id = ?
  `).run(id);

  return result.changes > 0;
}

export function vehicleExists(id: number): boolean {
  const db = getDatabase();

  const result = db.prepare(`
    SELECT COUNT(*) as count FROM vehicles WHERE id = ?
  `).get(id) as { count: number };

  return result.count > 0;
}
