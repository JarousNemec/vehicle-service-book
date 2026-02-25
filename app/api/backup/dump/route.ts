import { NextRequest, NextResponse } from 'next/server';
import { createBackupBuffer } from '@/lib/backup/backup';

function isLocalRequest(request: NextRequest): boolean {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');

  const ip = forwarded?.split(',')[0]?.trim() || realIp || '';
  return ip === '127.0.0.1' || ip === '::1' || ip === '';
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  if (!isLocalRequest(request)) {
    return NextResponse.json({ error: 'Přístup odepřen' }, { status: 403 });
  }

  try {
    const buffer = createBackupBuffer();

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const datePart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const filename = `backup_${datePart}.zip`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(buffer.length),
      },
    });
  } catch (err) {
    console.error('[Backup] Dump error:', err);
    return NextResponse.json({ error: 'Chyba při vytváření zálohy' }, { status: 500 });
  }
}
