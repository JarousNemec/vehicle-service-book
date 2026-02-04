import { NextRequest, NextResponse } from 'next/server';
import { getServiceRecordsByVehicleId, createServiceRecord } from '@/lib/db/service-records';
import { vehicleExists } from '@/lib/db/vehicles';
import type { CreateServiceRecordRequest } from '@/lib/types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: vehicleIdStr } = await params;
    const vehicleId = parseInt(vehicleIdStr, 10);

    if (isNaN(vehicleId)) {
      return NextResponse.json(
        { error: 'Neplatné ID vozidla.', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    if (!vehicleExists(vehicleId)) {
      return NextResponse.json(
        { error: 'Vozidlo nenalezeno.', code: 'VEHICLE_NOT_FOUND' },
        { status: 404 }
      );
    }

    const records = getServiceRecordsByVehicleId(vehicleId);
    return NextResponse.json(records);

  } catch (error) {
    console.error('Get service records error:', error);
    return NextResponse.json(
      { error: 'Chyba při načítání servisních záznamů.', code: 'FETCH_ERROR' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: vehicleIdStr } = await params;
    const vehicleId = parseInt(vehicleIdStr, 10);

    if (isNaN(vehicleId)) {
      return NextResponse.json(
        { error: 'Neplatné ID vozidla.', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    if (!vehicleExists(vehicleId)) {
      return NextResponse.json(
        { error: 'Vozidlo nenalezeno.', code: 'VEHICLE_NOT_FOUND' },
        { status: 404 }
      );
    }

    const body: CreateServiceRecordRequest = await request.json();

    // Validation
    if (!body.date) {
      return NextResponse.json(
        { error: 'Datum je povinné.', code: 'DATE_REQUIRED' },
        { status: 400 }
      );
    }

    // Validate date format (ISO)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(body.date)) {
      return NextResponse.json(
        { error: 'Neplatný formát data. Očekáván ISO formát (YYYY-MM-DD).', code: 'INVALID_DATE_FORMAT' },
        { status: 400 }
      );
    }

    // Create service record
    const record = createServiceRecord(vehicleId, {
      date: body.date,
      odometer: body.odometer,
      notes: body.notes?.trim(),
    });

    return NextResponse.json(record, { status: 201 });

  } catch (error) {
    console.error('Create service record error:', error);
    return NextResponse.json(
      { error: 'Chyba při vytváření servisního záznamu.', code: 'CREATE_ERROR' },
      { status: 500 }
    );
  }
}
