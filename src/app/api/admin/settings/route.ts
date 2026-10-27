import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { fetchSettingsMap, updateSettingInDb } from '@/lib/supabase-server';

const settingsSchema = z.object({
  open: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'صيغة الوقت غير صالحة (HH:MM).'),
  close: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'صيغة الوقت غير صالحة (HH:MM).'),
  override: z.enum(['auto', 'force_open', 'force_closed']),
});

export async function GET(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const settings = await fetchSettingsMap();
  const schoolHours = (settings.school_hours as Record<string, unknown>) || {
    open: '07:00',
    close: '14:30',
    override: 'auto',
  };

  return NextResponse.json({ schoolHours });
}

export async function POST(request: NextRequest) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parseResult = settingsSchema.safeParse(body);

    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      return NextResponse.json(
        { error: 'validation_error', message: firstIssue?.message || 'بيانات غير صالحة' },
        { status: 400 }
      );
    }

    await updateSettingInDb('school_hours', parseResult.data);
    return NextResponse.json({ success: true, schoolHours: parseResult.data });
  } catch (err: any) {
    console.error('Error saving settings:', err);
    return NextResponse.json({ error: 'server_error', message: err.message }, { status: 500 });
  }
}
