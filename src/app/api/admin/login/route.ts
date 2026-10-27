import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  authenticateAdminUser,
  signAdminToken,
  ADMIN_COOKIE_OPTIONS,
  checkLoginRateLimit,
  resetLoginRateLimit,
} from '@/lib/admin-auth';
import { getClientIp } from '@/lib/device-auth';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'اسم المستخدم مطلوب.'),
  password: z.string().min(1, 'كلمة المرور مطلوبة.'),
});

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);

    // 1. Check Rate Limit (5 attempts per 15 minutes per IP)
    const rateCheck = checkLoginRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: 'rate_limited',
          message: `تجاوزت الحد المسموح به من المحاولات (5 محاولات). يرجى الانتظار ${Math.ceil(
            (rateCheck.retryAfterSec || 900) / 60
          )} دقيقة قبل المحاولة مرة أخرى.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parseResult = loginSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'invalid_input', message: 'يرجى إدخال اسم المستخدم وكلمة المرور.' },
        { status: 400 }
      );
    }

    const { username, password } = parseResult.data;

    // 2. Authenticate against Owner or DB Admins
    const admin = await authenticateAdminUser(username, password);

    if (!admin) {
      return NextResponse.json(
        {
          error: 'invalid_credentials',
          message: 'بيانات الدخول غير صحيحة.',
        },
        { status: 401 }
      );
    }

    // 3. Reset rate limit upon successful login
    resetLoginRateLimit(ip);

    // 4. Issue signed admin session token
    const token = signAdminToken(admin);

    const response = NextResponse.json({
      success: true,
      admin: {
        id: admin.id,
        username: admin.username,
        role: admin.role,
      },
    });

    response.cookies.set({
      ...ADMIN_COOKIE_OPTIONS,
      value: token,
    });

    return response;
  } catch (err) {
    console.error('Error during admin login:', err);
    return NextResponse.json(
      { error: 'server_error', message: 'حدث خطأ في النظام أثناء تسجيل الدخول.' },
      { status: 500 }
    );
  }
}
