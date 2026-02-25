import { NextRequest, NextResponse } from 'next/server';
import { restoreBackup } from '@/lib/backup/backup';

function isLocalRequest(request: NextRequest): boolean {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');

  const ip = forwarded?.split(',')[0]?.trim() || realIp || '';
  return ip === '127.0.0.1' || ip === '::1' || ip === '';
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!isLocalRequest(request)) {
    return NextResponse.json({ error: 'Přístup odepřen' }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: 'Chybí soubor zálohy' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    restoreBackup(buffer);

    return NextResponse.json({ success: true, message: 'Záloha obnovena' });
  } catch (err) {
    console.error('[Backup] Restore error:', err);
    const message = err instanceof Error ? err.message : 'Chyba při obnově zálohy';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
