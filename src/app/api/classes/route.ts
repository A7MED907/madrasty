import { NextRequest, NextResponse } from 'next/server';
import { fetchAllClasses } from '@/lib/supabase-server';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';

export async function GET(request: NextRequest) {
  try {
    // Security critical: Only authenticated admins/owner can list school classes
    const session = getAuthenticatedAdmin(request);
    if (!session) {
      return NextResponse.json({ error: 'unauthorized', classes: [] }, { status: 403 });
    }

    const classes = await fetchAllClasses();
    return NextResponse.json({ classes });
  } catch (error) {
    if ((error as { digest?: string })?.digest?.startsWith('NEXT_')) {
      throw error;
    }
    console.error('Error fetching classes:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve classes' },
      { status: 500 }
    );
  }
}
