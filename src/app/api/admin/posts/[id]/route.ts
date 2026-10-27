import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { updatePostStatus, togglePostResolvedInDb, deletePostFromDb } from '@/lib/supabase-server';
import { PostStatus } from '@/types/database';

const updatePostSchema = z.object({
  status: z.enum(['published', 'pending_review', 'rejected', 'deleted']).optional(),
  resolved: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { id: postId } = await params;
  const body = await request.json();
  const parseResult = updatePostSchema.safeParse(body);

  if (!parseResult.success) {
    return NextResponse.json({ error: 'invalid_data' }, { status: 400 });
  }

  const { status, resolved } = parseResult.data;

  // Handle resolved toggle
  if (resolved !== undefined) {
    const res = await togglePostResolvedInDb(postId, resolved);
    if (!res) {
      return NextResponse.json({ error: 'failed_to_update_resolved' }, { status: 500 });
    }
    return NextResponse.json({ success: true, resolved_at: res.resolved_at });
  }

  // Handle status update
  if (status) {
    const success = await updatePostStatus(postId, status as PostStatus);
    if (!success) {
      return NextResponse.json({ error: 'update_failed' }, { status: 500 });
    }
    return NextResponse.json({ success: true, status });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { id: postId } = await params;
  const success = await deletePostFromDb(postId);

  if (!success) {
    return NextResponse.json({ error: 'delete_failed' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
