import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { fetchAdminUsers, createAdminAccountInDb } from '@/lib/supabase-server';

const createAdminSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل.')
    .max(30, 'اسم المستخدم لا يزيد عن 30 حرف.')
    .regex(/^[a-zA-Z0-9_]+$/, 'اسم المستخدم يجب أن يحتوي حروف وأرقام إنجليزية وشرطة سفلية فقط.'),
  password: z.string().min(8, 'كلمة المرور يجب أن لا تقل عن 8 خانات.'),
});

export async function GET(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  // Only owner can view other admins
  if (session.role !== 'owner') {
    return NextResponse.json({ error: 'forbidden', message: 'صلاحية المالك فقط.' }, { status: 403 });
  }

  const admins = await fetchAdminUsers();

  const ownerUsername = process.env.OWNER_USERNAME || 'owner';
  const fullList = [
    {
      id: 'system-owner',
      username: ownerUsername,
      role: 'owner',
      created_at: new Date().toISOString(),
      isProtected: true,
    },
    ...admins.map((a) => ({ ...a, isProtected: false })),
  ];

  return NextResponse.json({ admins: fullList });
}

export async function POST(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  // Only owner can create new admin accounts
  if (session.role !== 'owner') {
    return NextResponse.json({ error: 'forbidden', message: 'صلاحية المالك فقط.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parseResult = createAdminSchema.safeParse(body);

    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      return NextResponse.json(
        { error: 'validation_error', message: firstIssue?.message || 'بيانات غير صالحة' },
        { status: 400 }
      );
    }

    const { username, password } = parseResult.data;
    const passwordHash = await bcrypt.hash(password, 10);

    const newAdmin = await createAdminAccountInDb(username, passwordHash);
    return NextResponse.json({ success: true, admin: newAdmin });
  } catch (err: any) {
    console.error('Error creating admin account:', err);
    return NextResponse.json({ error: 'server_error', message: err.message }, { status: 500 });
  }
}
