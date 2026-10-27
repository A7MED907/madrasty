import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { updateNewsInDb, deleteNewsInDb } from '@/lib/supabase-server';

const updateNewsSchema = z.object({
  title: z.string().trim().min(3).optional(),
  body: z.string().trim().min(5).optional(),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { id: newsId } = await params;
  const body = await request.json();
  const parseResult = updateNewsSchema.safeParse(body);

  if (!parseResult.success) {
    return NextResponse.json({ error: 'invalid_data' }, { status: 400 });
  }

  const updated = await updateNewsInDb(newsId, parseResult.data);
  if (!updated) {
    return NextResponse.json({ error: 'update_failed' }, { status: 500 });
  }

  return NextResponse.json({ success: true, news: updated });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { id: newsId } = await params;
  const success = await deleteNewsInDb(newsId);

  if (!success) {
    return NextResponse.json({ error: 'delete_failed' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
