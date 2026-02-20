import { NextRequest, NextResponse } from 'next/server';
import { parseIdParam, notFoundResponse, errorResponse } from '@/lib/utils/api-helpers';
import { vehicleExists, setCoverPhoto } from '@/lib/db/vehicles';
import { getFileById } from '@/lib/db/files';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const { id: vehicleId, error: idError } = parseIdParam(idStr, 'vozidla');
  if (idError) return idError;

  if (!vehicleExists(vehicleId)) {
    return notFoundResponse('Vozidlo');
  }

  let body: { file_id: number | null };
  try {
    body = await request.json();
  } catch {
    return errorResponse('Neplatný formát požadavku.', 'INVALID_BODY', 400);
  }

  const { file_id } = body;

  if (file_id !== null) {
    if (typeof file_id !== 'number') {
      return errorResponse('Neplatné file_id.', 'INVALID_FILE_ID', 400);
    }

    const file = getFileById(file_id);
    if (!file) {
      return notFoundResponse('Soubor');
    }
    if (file.entity_type !== 'vehicle' || file.entity_id !== vehicleId) {
      return errorResponse('Soubor nepatří tomuto vozidlu.', 'FILE_NOT_OWNED', 400);
    }
    if (file.file_category !== 'photo') {
      return errorResponse('Soubor není fotografie.', 'NOT_A_PHOTO', 400);
    }
  }

  setCoverPhoto(vehicleId, file_id);

  return NextResponse.json({ cover_photo_id: file_id });
}
