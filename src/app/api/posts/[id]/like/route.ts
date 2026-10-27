import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME, verifyDeviceToken } from '@/lib/device-auth';
import { togglePostLike } from '@/lib/supabase-server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rawCookie = request.cookies.get(COOKIE_NAME)?.value;
    const rawHeader = request.headers.get('x-device-token');
    const deviceId = verifyDeviceToken(rawCookie || rawHeader);

    if (!deviceId) {
      return NextResponse.json(
        { error: 'unauthorized', message: 'جلسة الجهاز غير صالحة.' },
        { status: 401 }
      );
    }

    const { id: postId } = await params;
    if (!postId) {
      return NextResponse.json({ error: 'invalid_post_id' }, { status: 400 });
    }

    const result = await togglePostLike(postId, deviceId);
    return NextResponse.json({
      success: true,
      liked: result.liked,
      likesCount: result.likesCount,
    });
  } catch (error) {
    console.error('Error toggling like:', error);
    return NextResponse.json(
      { error: 'server_error', message: 'تعذر تحديث الإعجاب.' },
      { status: 500 }
    );
  }
}
