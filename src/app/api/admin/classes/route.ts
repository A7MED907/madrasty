import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { createClassInDb, fetchAllClasses } from '@/lib/supabase-server';

const createClassSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'رمز الفصل مطلوب.')
    .max(10, 'الرمز لا يزيد عن 10 أحرف.')
    .regex(/^[A-Za-z0-9]+$/, 'رمز الفصل يجب أن يكون حروف وأرقام إنجليزية فقط (مثل 2B).'),
  name: z.string().trim().min(3, 'اسم الفصل مطلوب.'),
});

export async function GET(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const classes = await fetchAllClasses();
  return NextResponse.json({ classes });
}

export async function POST(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parseResult = createClassSchema.safeParse(body);

    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      return NextResponse.json(
        { error: 'validation_error', message: firstIssue?.message || 'بيانات غير صالحة' },
        { status: 400 }
      );
    }

    const newClass = await createClassInDb(parseResult.data.code, parseResult.data.name);
    return NextResponse.json({ success: true, class: newClass });
  } catch (err: any) {
    console.error('Error creating class:', err);
    return NextResponse.json({ error: 'server_error', message: err.message }, { status: 500 });
  }
}
