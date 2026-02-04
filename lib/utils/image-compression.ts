import sharp from 'sharp';

const MAX_DIMENSION = 2048;
const WEBP_QUALITY = 85;
const COMPRESSION_THRESHOLD_MB = 5;

export async function compressImage(buffer: Buffer, mimeType: string): Promise<{
  buffer: Buffer<ArrayBuffer>;
  mimeType: string;
}> {
  try {
    const image = sharp(buffer);
    const metadata = await image.metadata();

    // Determine if compression is needed
    const sizeInMB = buffer.length / (1024 * 1024);
    const needsResize = (metadata.width && metadata.width > MAX_DIMENSION) ||
                        (metadata.height && metadata.height > MAX_DIMENSION);
    const needsCompression = sizeInMB > COMPRESSION_THRESHOLD_MB;

    // If no compression needed and already WebP, return original
    if (!needsResize && !needsCompression && mimeType === 'image/webp') {
      return { buffer: buffer as Buffer<ArrayBuffer>, mimeType };
    }

    let pipeline = image;

    // Resize if needed
    if (needsResize) {
      pipeline = pipeline.resize(MAX_DIMENSION, MAX_DIMENSION, {
        fit: 'inside',
        withoutEnlargement: true,
      });
    }

    // Convert to WebP with quality setting
    const compressedBuffer = await pipeline
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();

    return {
      buffer: compressedBuffer as Buffer<ArrayBuffer>,
      mimeType: 'image/webp',
    };
  } catch (error) {
    console.error('Image compression failed:', error);
    // Return original if compression fails
    return { buffer: buffer as Buffer<ArrayBuffer>, mimeType };
  }
}

export function getFileExtension(mimeType: string): string {
  const mimeMap: { [key: string]: string } = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'application/pdf': '.pdf',
  };

  return mimeMap[mimeType] || '';
}

export function isImageMimeType(mimeType: string): boolean {
  return ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(mimeType);
}

export function isPdfMimeType(mimeType: string): boolean {
  return mimeType === 'application/pdf';
}

export function validateFileMimeType(mimeType: string, category: 'photo' | 'document'): boolean {
  if (category === 'photo') {
    return isImageMimeType(mimeType);
  } else if (category === 'document') {
    return isPdfMimeType(mimeType);
  }
  return false;
}
