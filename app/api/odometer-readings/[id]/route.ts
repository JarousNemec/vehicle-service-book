import { NextRequest, NextResponse } from 'next/server';
import { getOdometerReadingById, updateOdometerReading, deleteOdometerReading } from '@/lib/db/odometer-readings';
import { parseIdParam, notFoundResponse, errorResponse } from '@/lib/utils/api-helpers';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const { id, error } = parseIdParam(idStr, 'odečtu');
    if (error) return error;

    if (!getOdometerReadingById(id)) {
      return notFoundResponse('Odečet');
    }

    const body = await request.json();
    const update: { date?: string; value?: number; notes?: string | null } = {};

    if (body.date !== undefined) {
      if (!body.date || body.date.trim().length === 0) {
        return errorResponse('Datum je povinné.', 'DATE_REQUIRED', 400);
      }
      update.date = body.date.trim();
    }

    if (body.value !== undefined) {
      const value = Number(body.value);
      if (!Number.isInteger(value) || value < 0) {
        return errorResponse('Hodnota tachometru musí být kladné celé číslo.', 'INVALID_VALUE', 400);
      }
      update.value = value;
    }

    if (body.notes !== undefined) {
      update.notes = body.notes?.trim() || null;
    }

    const updated = updateOdometerReading(id, update);
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Update odometer reading error:', error);
    return errorResponse('Chyba při aktualizaci odečtu.', 'UPDATE_ERROR');
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const { id, error } = parseIdParam(idStr, 'odečtu');
    if (error) return error;

    const reading = getOdometerReadingById(id);
    if (!reading) {
      return notFoundResponse('Odečet');
    }

    deleteOdometerReading(id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Delete odometer reading error:', error);
    return errorResponse('Chyba při mazání odečtu tachometru.', 'DELETE_ERROR');
  }
}
