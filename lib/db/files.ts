import { getDatabase } from './index';
import type { VehicleFile, FileUploadRequest } from '../types';
import fs from 'fs';
import path from 'path';

const UPLOADS_PATH = process.env.UPLOADS_PATH || path.join(process.cwd(), 'data', 'uploads');

export function getFileById(id: number): VehicleFile | null {
  const db = getDatabase();

  const file = db.prepare(`
    SELECT * FROM files WHERE id = ?
  `).get(id) as VehicleFile | undefined;

  return file || null;
}

export function getFilesByEntity(entityType: string, entityId: number, fileCategory?: string): VehicleFile[] {
  const db = getDatabase();

  let query = `
    SELECT * FROM files
    WHERE entity_type = ? AND entity_id = ?
  `;

  const params: (string | number)[] = [entityType, entityId];

  if (fileCategory) {
    query += ` AND file_category = ?`;
    params.push(fileCategory);
  }

  query += ` ORDER BY uploaded_at DESC`;

  const files = db.prepare(query).all(...params) as VehicleFile[];

  return files;
}

export function createFileRecord(data: {
  filename: string;
  original_name: string;
  mime_type: string;
  size: number;
  entity_type: string;
  entity_id: number;
  file_category: string;
}): VehicleFile {
  const db = getDatabase();

  const result = db.prepare(`
    INSERT INTO files (filename, original_name, mime_type, size, entity_type, entity_id, file_category)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.filename,
    data.original_name,
    data.mime_type,
    data.size,
    data.entity_type,
    data.entity_id,
    data.file_category
  );

  const file = db.prepare(`
    SELECT * FROM files WHERE id = ?
  `).get(result.lastInsertRowid) as VehicleFile;

  return file;
}

export function deleteFile(id: number): boolean {
  const db = getDatabase();

  // Get file info first to delete from filesystem
  const file = getFileById(id);

  if (!file) {
    return false;
  }

  // Delete from database
  const result = db.prepare(`
    DELETE FROM files WHERE id = ?
  `).run(id);

  // Clear cover_photo_id on any vehicle that references this file
  if (result.changes > 0) {
    db.prepare(`UPDATE vehicles SET cover_photo_id = NULL WHERE cover_photo_id = ?`).run(id);
    const filePath = path.join(UPLOADS_PATH, file.filename);
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error(`Failed to delete file from filesystem: ${filePath}`, error);
    }
  }

  return result.changes > 0;
}

export function deleteFilesByEntity(entityType: string, entityId: number): number {
  const files = getFilesByEntity(entityType, entityId);

  let deletedCount = 0;

  for (const file of files) {
    if (deleteFile(file.id)) {
      deletedCount++;
    }
  }

  return deletedCount;
}

export function getFilePath(filename: string): string {
  return path.join(UPLOADS_PATH, filename);
}

export function ensureUploadsDirectory(): void {
  if (!fs.existsSync(UPLOADS_PATH)) {
    fs.mkdirSync(UPLOADS_PATH, { recursive: true });
  }
}
