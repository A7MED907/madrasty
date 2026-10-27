import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { createEventInDb, fetchSchoolEvents } from '@/lib/supabase-server';

const createEventSchema = z.object({
  title: z.string().trim().min(2, 'عنوان الفعالية مطلوب.'),
  description: z.string().trim().min(5, 'تفاصيل الفعالية مطلوبة.'),
  startsAt: z.string().min(1, 'تاريخ وتوقيت الفعالية مطلوب.'),
  requirements: z.string().optional().nullable(),
  imageUrl: z.string().url().optional().nullable().or(z.literal('')),
});

export async function GET(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const events = await fetchSchoolEvents();
  return NextResponse.json({ events });
}

export async function POST(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parseResult = createEventSchema.safeParse(body);

    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      return NextResponse.json(
        { error: 'validation_error', message: firstIssue?.message || 'بيانات غير صالحة' },
        { status: 400 }
      );
    }

    const newEvent = await createEventInDb({
      title: parseResult.data.title,
      description: parseResult.data.description,
      startsAt: parseResult.data.startsAt,
      requirements: parseResult.data.requirements,
      imageUrl: parseResult.data.imageUrl || null,
    });

    return NextResponse.json({ success: true, event: newEvent });
  } catch (err: any) {
    console.error('Error creating event:', err);
    return NextResponse.json({ error: 'server_error', message: err.message }, { status: 500 });
  }
}
