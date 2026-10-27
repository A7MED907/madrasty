import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { fetchAdminPosts } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filter = (searchParams.get('filter') as 'all' | 'pending_review') || 'all';

  const posts = await fetchAdminPosts(filter);
  return NextResponse.json({ posts });
}
