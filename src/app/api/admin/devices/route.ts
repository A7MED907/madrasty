import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { fetchBlockedDevices } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const devices = await fetchBlockedDevices();
    return NextResponse.json({ devices });
  } catch (error) {
    console.error('Failed to fetch blocked devices:', error);
    return NextResponse.json(
      { error: 'failed_to_fetch_devices' },
      { status: 500 }
    );
  }
}

