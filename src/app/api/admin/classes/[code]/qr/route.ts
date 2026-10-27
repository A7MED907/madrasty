import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { code } = await params;
  const cleanCode = code.trim().toUpperCase();

  // Resolve base site url
  const origin =
    process.env.NEXT_PUBLIC_APP_URL ||
    request.headers.get('origin') ||
    'http://localhost:3000';

  const targetUrl = `${origin}/?c=${encodeURIComponent(cleanCode)}`;

  try {
    const qrDataUrl = await QRCode.toDataURL(targetUrl, {
      width: 500,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#2B2A26',
        light: '#FFFFFF',
      },
    });

    return NextResponse.json({
      success: true,
      classCode: cleanCode,
      targetUrl,
      qrDataUrl,
    });
  } catch (err: any) {
    console.error('Error generating QR code:', err);
    return NextResponse.json(
      { error: 'qr_generation_failed', message: err.message },
      { status: 500 }
    );
  }
}
