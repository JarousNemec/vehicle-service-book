import { NextRequest, NextResponse } from 'next/server';
import { serviceRecordExists } from '@/lib/db/service-records';
import { createServicePart } from '@/lib/db/service-parts';
import type { CreateServicePartRequest } from '@/lib/types';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const serviceRecordId = parseInt(params.id, 10);

    if (!serviceRecordExists(serviceRecordId)) {
      return NextResponse.json(
        { error: 'Servisní záznam nenalezen' },
        { status: 404 }
      );
    }

    const body = await request.json() as CreateServicePartRequest;

    if (!body.name?.trim()) {
      return NextResponse.json(
        { error: 'Název dílu je povinný' },
        { status: 400 }
      );
    }

    const part = createServicePart(serviceRecordId, {
      name: body.name.trim(),
      quantity: body.quantity?.trim(),
      notes: body.notes?.trim(),
    });

    return NextResponse.json(part, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Chyba při vytváření dílu' },
      { status: 500 }
    );
  }
}
