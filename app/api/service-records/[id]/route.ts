import { NextRequest, NextResponse } from 'next/server';
import { getServiceRecordById, updateServiceRecord, deleteServiceRecord, serviceRecordExists } from '@/lib/db/service-records';
import { deleteFilesByEntity } from '@/lib/db/files';
import { parseIdParam, notFoundResponse } from '@/lib/utils/api-helpers';
import type { UpdateServiceRecordRequest } from '@/lib/types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const { id, error } = parseIdParam(idStr, 'záznamu');
    if (error) return error;

    const record = getServiceRecordById(id);

    if (!record) {
      return notFoundResponse('Servisní záznam');
    }

    return NextResponse.json(record);

  } catch (error) {
    console.error('Get service record error:', error);
    return NextResponse.json(
      { error: 'Chyba při načítání servisního záznamu.', code: 'FETCH_ERROR' },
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
    const { id, error } = parseIdParam(idStr, 'záznamu');
    if (error) return error;

    if (!serviceRecordExists(id)) {
      return notFoundResponse('Servisní záznam');
    }

    const body: UpdateServiceRecordRequest = await request.json();

    // Validate date format if provided
    if (body.date !== undefined) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(body.date)) {
        return NextResponse.json(
          { error: 'Neplatný formát data. Očekáván ISO formát (YYYY-MM-DD).', code: 'INVALID_DATE_FORMAT' },
          { status: 400 }
        );
      }
    }

    const updateData: UpdateServiceRecordRequest = {};
    if (body.date !== undefined) {
      updateData.date = body.date;
    }
    if (body.odometer !== undefined) {
      updateData.odometer = body.odometer;
    }
    if (body.notes !== undefined) {
      updateData.notes = body.notes?.trim();
    }

    const record = updateServiceRecord(id, updateData);

    return NextResponse.json(record);

  } catch (error) {
    console.error('Update service record error:', error);
    return NextResponse.json(
      { error: 'Chyba při aktualizaci servisního záznamu.', code: 'UPDATE_ERROR' },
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
    const { id, error } = parseIdParam(idStr, 'záznamu');
    if (error) return error;

    if (!serviceRecordExists(id)) {
      return notFoundResponse('Servisní záznam');
    }

    // Delete all files associated with the service record
    deleteFilesByEntity('service_record', id);

    // Delete service record
    const deleted = deleteServiceRecord(id);

    if (!deleted) {
      return NextResponse.json(
        { error: 'Chyba při mazání servisního záznamu.', code: 'DELETE_ERROR' },
        { status: 500 }
      );
    }

    return new NextResponse(null, { status: 204 });

  } catch (error) {
    console.error('Delete service record error:', error);
    return NextResponse.json(
      { error: 'Chyba při mazání servisního záznamu.', code: 'DELETE_ERROR' },
      { status: 500 }
    );
  }
}
