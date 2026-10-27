import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { createNewsInDb, fetchSchoolNews } from '@/lib/supabase-server';

const createNewsSchema = z.object({
  title: z.string().trim().min(3, 'عنوان الخبر مطلوب.'),
  body: z.string().trim().min(5, 'نص الإعلان الرسمي مطلوب.'),
});

export async function GET(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const news = await fetchSchoolNews();
  return NextResponse.json({ news });
}

export async function POST(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parseResult = createNewsSchema.safeParse(body);

    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      return NextResponse.json(
        { error: 'validation_error', message: firstIssue?.message || 'بيانات غير صالحة' },
        { status: 400 }
      );
    }

    const newNews = await createNewsInDb({
      title: parseResult.data.title,
      body: parseResult.data.body,
    });

    return NextResponse.json({ success: true, news: newNews });
  } catch (err: any) {
    console.error('Error creating news:', err);
    return NextResponse.json({ error: 'server_error', message: err.message }, { status: 500 });
  }
}
