import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { toggleDeviceBlockInDb } from '@/lib/supabase-server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { id: deviceId } = await params;
  const result = await toggleDeviceBlockInDb(deviceId);

  if (!result) {
    return NextResponse.json({ error: 'device_not_found' }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    deviceId,
    canPost: result.can_post,
    message: result.can_post ? 'تم رفع الحظر عن الجهاز بنجاح' : 'تم حظر الجهاز من النشر بنجاح',
  });
}
