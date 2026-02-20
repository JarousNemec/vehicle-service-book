import { v4 as uuidv4 } from 'uuid';
import { getFileExtension } from './image-compression';

const MAX_FILE_SIZE_PHOTO = 50 * 1024 * 1024; // 50 MB
const MAX_FILE_SIZE_DOCUMENT = 250 * 1024 * 1024; // 250 MB (Fáze 2)

export function generateUniqueFilename(originalName: string, mimeType: string): string {
  const extension = getFileExtension(mimeType);
  const uuid = uuidv4();
  return `${uuid}${extension}`;
}

export function validateFileSize(size: number, category: 'photo' | 'document'): { valid: boolean; error?: string } {
  const maxSize = category === 'photo' ? MAX_FILE_SIZE_PHOTO : MAX_FILE_SIZE_DOCUMENT;

  if (size > maxSize) {
    const maxSizeMB = maxSize / (1024 * 1024);
    return {
      valid: false,
      error: `Soubor je příliš velký. Maximální velikost pro ${category === 'photo' ? 'fotografie' : 'dokumenty'} je ${maxSizeMB} MB.`,
    };
  }

  return { valid: true };
}

