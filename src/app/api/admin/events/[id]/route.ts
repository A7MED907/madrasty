import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { updateEventInDb, deleteEventInDb } from '@/lib/supabase-server';

const updateEventSchema = z.object({
  title: z.string().trim().min(2).optional(),
  description: z.string().trim().min(5).optional(),
  startsAt: z.string().optional(),
  requirements: z.string().optional().nullable(),
  imageUrl: z.string().url().optional().nullable().or(z.literal('')),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { id: eventId } = await params;
  const body = await request.json();
  const parseResult = updateEventSchema.safeParse(body);

  if (!parseResult.success) {
    return NextResponse.json({ error: 'invalid_data' }, { status: 400 });
  }

  const updated = await updateEventInDb(eventId, parseResult.data);
  if (!updated) {
    return NextResponse.json({ error: 'update_failed' }, { status: 500 });
  }

  return NextResponse.json({ success: true, event: updated });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { id: eventId } = await params;
  const success = await deleteEventInDb(eventId);

  if (!success) {
    return NextResponse.json({ error: 'delete_failed' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
