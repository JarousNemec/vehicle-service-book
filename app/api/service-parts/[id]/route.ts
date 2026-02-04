import { NextRequest, NextResponse } from 'next/server';
import { updateServicePart, deleteServicePart } from '@/lib/db/service-parts';
import { parseIdParam, notFoundResponse } from '@/lib/utils/api-helpers';
import type { UpdateServicePartRequest } from '@/lib/types';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const { id, error } = parseIdParam(params.id, 'dílu');
    if (error) return error;

    const body = await request.json() as UpdateServicePartRequest;

    const part = updateServicePart(id, body);

    if (!part) {
      return notFoundResponse('Díl');
    }

    return NextResponse.json(part);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Chyba při aktualizaci dílu' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const { id, error } = parseIdParam(params.id, 'dílu');
    if (error) return error;

    const success = deleteServicePart(id);

    if (!success) {
      return notFoundResponse('Díl');
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Chyba při mazání dílu' },
      { status: 500 }
    );
  }
}
