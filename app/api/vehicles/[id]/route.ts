import { NextRequest, NextResponse } from 'next/server';
import { getVehicleById, updateVehicle, deleteVehicle, vehicleExists } from '@/lib/db/vehicles';
import { deleteFilesByEntity } from '@/lib/db/files';
import { parseIdParam, notFoundResponse } from '@/lib/utils/api-helpers';
import type { UpdateVehicleRequest } from '@/lib/types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const { id, error } = parseIdParam(idStr, 'vozidla');
    if (error) return error;

    const vehicle = getVehicleById(id);

    if (!vehicle) {
      return notFoundResponse('Vozidlo');
    }

    return NextResponse.json(vehicle);

  } catch (error) {
    console.error('Get vehicle error:', error);
    return NextResponse.json(
      { error: 'Chyba při načítání vozidla.', code: 'FETCH_ERROR' },
      { status: 500 }
    );
  }
}

export async function PUT(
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

    const body: UpdateVehicleRequest = await request.json();

    // Trim strings if provided
    const updateData: UpdateVehicleRequest = {};
    if (body.name !== undefined) {
      if (body.name.trim().length === 0) {
        return NextResponse.json(
          { error: 'Název vozidla nesmí být prázdný.', code: 'NAME_REQUIRED' },
          { status: 400 }
        );
      }
      updateData.name = body.name.trim();
    }
    if (body.notes !== undefined) {
      updateData.notes = body.notes?.trim();
    }
    if (body.odometer_type !== undefined) {
      if (!['km', 'mth'].includes(body.odometer_type)) {
        return NextResponse.json(
          { error: 'Neplatný typ odometru. Povolené hodnoty: km, mth.', code: 'INVALID_ODOMETER_TYPE' },
          { status: 400 }
        );
      }
      updateData.odometer_type = body.odometer_type;
    }

    const vehicle = updateVehicle(id, updateData);

    return NextResponse.json(vehicle);

  } catch (error: any) {
    console.error('Update vehicle error:', error);

    // Check for unique constraint violation
    if (error.message?.includes('UNIQUE constraint')) {
      return NextResponse.json(
        { error: 'Vozidlo s tímto názvem již existuje.', code: 'NAME_DUPLICATE' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Chyba při aktualizaci vozidla.', code: 'UPDATE_ERROR' },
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
    const { id, error } = parseIdParam(idStr, 'vozidla');
    if (error) return error;

    if (!vehicleExists(id)) {
      return notFoundResponse('Vozidlo');
    }

    // Delete all files associated with the vehicle
    deleteFilesByEntity('vehicle', id);

    // Delete vehicle (CASCADE will handle service_records)
    const deleted = deleteVehicle(id);

    if (!deleted) {
      return NextResponse.json(
        { error: 'Chyba při mazání vozidla.', code: 'DELETE_ERROR' },
        { status: 500 }
      );
    }

    return new NextResponse(null, { status: 204 });

  } catch (error) {
    console.error('Delete vehicle error:', error);
    return NextResponse.json(
      { error: 'Chyba při mazání vozidla.', code: 'DELETE_ERROR' },
      { status: 500 }
    );
  }
}
