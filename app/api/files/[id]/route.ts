import { NextRequest, NextResponse } from 'next/server';
import { getFileById, deleteFile, getFilePath } from '@/lib/db/files';
import { parseIdParam, notFoundResponse } from '@/lib/utils/api-helpers';
import fs from 'fs/promises';
import { stat } from 'fs/promises';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const { id, error } = parseIdParam(idStr, 'souboru');
    if (error) return error;

    const file = getFileById(id);

    if (!file) {
      return notFoundResponse('Soubor');
    }

    const filePath = getFilePath(file.filename);

    // Check if file exists on filesystem
    try {
      await stat(filePath);
    } catch {
      return NextResponse.json(
        { error: 'Soubor nenalezen na disku.', code: 'FILE_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Read file
    const fileBuffer = await fs.readFile(filePath);

    // Return file with appropriate headers
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': file.mime_type,
        'Content-Length': file.size.toString(),
        'Content-Disposition': `inline; filename="${encodeURIComponent(file.original_name)}"`,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });

  } catch (error) {
    console.error('Get file error:', error);
    return NextResponse.json(
      { error: 'Chyba při načítání souboru.', code: 'FETCH_ERROR' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const { id, error } = parseIdParam(idStr, 'souboru');
    if (error) return error;

    const file = getFileById(id);

    if (!file) {
      return notFoundResponse('Soubor');
    }

    // Delete file (handles both DB and filesystem)
    const deleted = deleteFile(id);

    if (!deleted) {
      return NextResponse.json(
        { error: 'Chyba při mazání souboru.', code: 'DELETE_ERROR' },
        { status: 500 }
      );
    }

    return new NextResponse(null, { status: 204 });

  } catch (error) {
    console.error('Delete file error:', error);
    return NextResponse.json(
      { error: 'Chyba při mazání souboru.', code: 'DELETE_ERROR' },
      { status: 500 }
    );
  }
}
