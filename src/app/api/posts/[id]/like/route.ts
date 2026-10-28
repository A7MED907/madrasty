import { NextRequest, NextResponse } from 'next/server';
import {
  COOKIE_NAME,
  verifyDeviceToken,
  signDeviceToken,
  hashIp,
  parseDeviceName,
  getClientIp,
  DEVICE_COOKIE_OPTIONS,
} from '@/lib/device-auth';
import { togglePostLike, upsertDevice } from '@/lib/supabase-server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rawCookie = request.cookies.get(COOKIE_NAME)?.value;
    const rawHeader = request.headers.get('x-device-token');
    let deviceId = verifyDeviceToken(rawCookie || rawHeader);
    let newSignedToken: string | null = null;

    // Auto-create anonymous session if device token is missing/expired
    if (!deviceId) {
      const userAgent = request.headers.get('user-agent') || '';
      const phoneModel = parseDeviceName(userAgent);
      const ipHash = hashIp(getClientIp(request));

      const newDevice = await upsertDevice({
        userAgent: phoneModel,
        ipHash: ipHash,
      });
      deviceId = newDevice.id;
      newSignedToken = signDeviceToken(newDevice.id);
    }

    const { id: postId } = await params;
    if (!postId) {
      return NextResponse.json({ error: 'invalid_post_id' }, { status: 400 });
    }

    const result = await togglePostLike(postId, deviceId);
    const res = NextResponse.json({
      success: true,
      liked: result.liked,
      likesCount: result.likesCount,
      token: newSignedToken || undefined,
    });

    if (newSignedToken) {
      res.cookies.set(COOKIE_NAME, newSignedToken, DEVICE_COOKIE_OPTIONS);
    }
    return res;
  } catch (error) {
    console.error('Error toggling like:', error);
    return NextResponse.json(
      { error: 'server_error', message: 'تعذر تحديث الإعجاب.' },
      { status: 500 }
    );
  }
}
