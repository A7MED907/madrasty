import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import { deleteAdminAccountInDb } from '@/lib/supabase-server';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getAuthenticatedAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  if (session.role !== 'owner') {
    return NextResponse.json({ error: 'forbidden', message: 'صلاحية المالك فقط.' }, { status: 403 });
  }

  const { id: adminId } = await params;

  if (adminId === 'system-owner' || adminId === 'owner-system-id') {
    return NextResponse.json(
      { error: 'protected', message: 'لا يمكن حذف حساب مالك النظام.' },
      { status: 400 }
    );
  }

  const success = await deleteAdminAccountInDb(adminId);
  if (!success) {
    return NextResponse.json({ error: 'delete_failed' }, { status: 500 });
  }

  return NextResponse.json({ success: true, message: 'تم حذف حساب المشرف بنجاح.' });
}
