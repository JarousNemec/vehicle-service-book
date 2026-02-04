import { NextRequest, NextResponse } from 'next/server';
import { getAllVehicles, createVehicle } from '@/lib/db/vehicles';
import type { CreateVehicleRequest } from '@/lib/types';

export async function GET() {
  try {
    const vehicles = getAllVehicles();
    return NextResponse.json(vehicles);
  } catch (error) {
    console.error('Get vehicles error:', error);
    return NextResponse.json(
      { error: 'Chyba při načítání vozidel.', code: 'FETCH_ERROR' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: CreateVehicleRequest = await request.json();

    // Validation
    if (!body.name || body.name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Název vozidla je povinný.', code: 'NAME_REQUIRED' },
        { status: 400 }
      );
    }

    if (body.odometer_type && !['km', 'mth'].includes(body.odometer_type)) {
      return NextResponse.json(
        { error: 'Neplatný typ odometru. Povolené hodnoty: km, mth.', code: 'INVALID_ODOMETER_TYPE' },
        { status: 400 }
      );
    }

    // Create vehicle
    const vehicle = createVehicle({
      name: body.name.trim(),
      notes: body.notes?.trim(),
      odometer_type: body.odometer_type || 'km',
    });

    return NextResponse.json(vehicle, { status: 201 });

  } catch (error: any) {
    console.error('Create vehicle error:', error);

    // Check for unique constraint violation
    if (error.message?.includes('UNIQUE constraint')) {
      return NextResponse.json(
        { error: 'Vozidlo s tímto názvem již existuje.', code: 'NAME_DUPLICATE' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Chyba při vytváření vozidla.', code: 'CREATE_ERROR' },
      { status: 500 }
    );
  }
}
