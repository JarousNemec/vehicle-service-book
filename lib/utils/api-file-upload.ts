/**
 * File upload utilities for API operations
 */

export interface FileUploadOptions {
  file: File;
  entityType: 'vehicle' | 'service_record';
  entityId: number;
  fileCategory: 'photo' | 'document';
}

/**
 * Upload a single file to the API
 * @throws Error if upload fails
 */
export async function uploadFile(options: FileUploadOptions): Promise<void> {
  const { file, entityType, entityId, fileCategory } = options;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('entity_type', entityType);
  formData.append('entity_id', entityId.toString());
  formData.append('file_category', fileCategory);

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || 'Chyba při nahrávání souboru.');
  }
}

export interface MultipleFilesUploadOptions {
  files: File[];
  entityType: 'vehicle' | 'service_record';
  entityId: number;
  fileCategory: 'photo' | 'document';
}

/**
 * Upload multiple files sequentially
 * @throws Error if any upload fails
 */
export async function uploadMultipleFiles(
  options: MultipleFilesUploadOptions
): Promise<void> {
  const { files, entityType, entityId, fileCategory } = options;

  for (const file of files) {
    await uploadFile({
      file,
      entityType,
      entityId,
      fileCategory,
    });
  }
}

/**
 * Upload mixed photo and document files
 * Used when creating entities with pending files
 */
export async function uploadMixedFiles(
  photos: File[],
  documents: File[],
  entityType: 'vehicle' | 'service_record',
  entityId: number
): Promise<void> {
  const allFiles = [
    ...photos.map(f => ({ file: f, category: 'photo' as const })),
    ...documents.map(f => ({ file: f, category: 'document' as const })),
  ];

  for (const { file, category } of allFiles) {
    await uploadFile({
      file,
      entityType,
      entityId,
      fileCategory: category,
    });
  }
}
