import { NextRequest, NextResponse } from 'next/server';
import { getOdometerReadings, createOdometerReading } from '@/lib/db/odometer-readings';
import { vehicleExists } from '@/lib/db/vehicles';
import { parseIdParam, notFoundResponse, errorResponse } from '@/lib/utils/api-helpers';
import type { CreateOdometerReadingRequest } from '@/lib/types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const { id, error } = parseIdParam(idStr, 'vozidla');
    if (error) return error;

    if (!vehicleExists(id)) {
      return notFoundResponse('Vozidlo');
    }

    const readings = getOdometerReadings(id);
    return NextResponse.json(readings);
  } catch (error) {
    console.error('Get odometer readings error:', error);
    return errorResponse('Chyba při načítání odečtů tachometru.', 'FETCH_ERROR');
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const { id, error } = parseIdParam(idStr, 'vozidla');
    if (error) return error;

    if (!vehicleExists(id)) {
      return notFoundResponse('Vozidlo');
    }

    const body: CreateOdometerReadingRequest = await request.json();

    if (!body.date || body.date.trim().length === 0) {
      return errorResponse('Datum je povinné.', 'DATE_REQUIRED', 400);
    }

    if (body.value === undefined || body.value === null) {
      return errorResponse('Hodnota tachometru je povinná.', 'VALUE_REQUIRED', 400);
    }

    const value = Number(body.value);
    if (!Number.isInteger(value) || value < 0) {
      return errorResponse('Hodnota tachometru musí být kladné celé číslo.', 'INVALID_VALUE', 400);
    }

    const reading = createOdometerReading(id, {
      date: body.date.trim(),
      value,
      notes: body.notes,
    });

    return NextResponse.json(reading, { status: 201 });
  } catch (error) {
    console.error('Create odometer reading error:', error);
    return errorResponse('Chyba při vytváření odečtu tachometru.', 'CREATE_ERROR');
  }
}
