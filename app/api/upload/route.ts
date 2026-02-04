import { NextRequest, NextResponse } from 'next/server';
import { createFileRecord, ensureUploadsDirectory, getFilePath } from '@/lib/db/files';
import { validateFileMimeType, compressImage, getFileExtension } from '@/lib/utils/image-compression';
import { generateUniqueFilename, validateFileSize } from '@/lib/utils/file-upload';
import fs from 'fs/promises';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

export async function POST(request: NextRequest) {
  try {
    // Parse multipart form data
    const formData = await request.formData();

    const file = formData.get('file') as File | null;
    const entityType = formData.get('entity_type') as string | null;
    const entityId = formData.get('entity_id') as string | null;
    const fileCategory = formData.get('file_category') as string | null;

    // Validation
    if (!file) {
      return NextResponse.json(
        { error: 'Soubor nebyl poskytnut.', code: 'FILE_MISSING' },
        { status: 400 }
      );
    }

    if (!entityType || !entityId || !fileCategory) {
      return NextResponse.json(
        { error: 'Chybí povinné parametry.', code: 'PARAMS_MISSING' },
        { status: 400 }
      );
    }

    if (entityType !== 'vehicle' && entityType !== 'service_record') {
      return NextResponse.json(
        { error: 'Neplatný typ entity.', code: 'INVALID_ENTITY_TYPE' },
        { status: 400 }
      );
    }

    if (fileCategory !== 'photo' && fileCategory !== 'document') {
      return NextResponse.json(
        { error: 'Neplatná kategorie souboru.', code: 'INVALID_FILE_CATEGORY' },
        { status: 400 }
      );
    }

    // Validate file size
    const sizeValidation = validateFileSize(file.size, fileCategory as 'photo' | 'document');
    if (!sizeValidation.valid) {
      return NextResponse.json(
        { error: sizeValidation.error, code: 'FILE_TOO_LARGE' },
        { status: 400 }
      );
    }

    // Validate MIME type
    if (!validateFileMimeType(file.type, fileCategory as 'photo' | 'document')) {
      return NextResponse.json(
        { error: `Nepodporovaný typ souboru. Pro ${fileCategory === 'photo' ? 'fotografie' : 'dokumenty'} jsou povoleny pouze ${fileCategory === 'photo' ? 'JPEG, PNG, WebP' : 'PDF'}.`, code: 'INVALID_MIME_TYPE' },
        { status: 400 }
      );
    }

    // Ensure uploads directory exists
    ensureUploadsDirectory();

    // Read file buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    let finalBuffer = buffer;
    let finalMimeType = file.type;

    // Compress image if it's a photo
    if (fileCategory === 'photo') {
      const compressed = await compressImage(buffer, file.type);
      finalBuffer = compressed.buffer;
      finalMimeType = compressed.mimeType;
    }

    // Generate unique filename
    const uniqueFilename = generateUniqueFilename(file.name, finalMimeType);
    const filePath = getFilePath(uniqueFilename);

    // Save file to disk
    await fs.writeFile(filePath, finalBuffer);

    // Create database record
    const fileRecord = createFileRecord({
      filename: uniqueFilename,
      original_name: file.name,
      mime_type: finalMimeType,
      size: finalBuffer.length,
      entity_type: entityType,
      entity_id: parseInt(entityId, 10),
      file_category: fileCategory,
    });

    // Return response
    return NextResponse.json({
      id: fileRecord.id,
      filename: fileRecord.filename,
      original_name: fileRecord.original_name,
      url: `/api/files/${fileRecord.id}`,
      mime_type: fileRecord.mime_type,
      size: fileRecord.size,
    }, { status: 201 });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Chyba při nahrávání souboru.', code: 'UPLOAD_ERROR' },
      { status: 500 }
    );
  }
}
