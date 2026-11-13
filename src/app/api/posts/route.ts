import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  COOKIE_NAME,
  verifyDeviceToken,
  signDeviceToken,
  hashIp,
  parseDeviceName,
  getClientIp,
  DEVICE_COOKIE_OPTIONS,
} from '@/lib/device-auth';
import { getAuthenticatedAdmin } from '@/lib/admin-auth';
import {
  fetchRankedPosts,
  fetchDeviceById,
  getDeviceLastPostTime,
  createPostInDb,
  upsertDevice,
  fetchSettingsMap,
  fetchClassByCode,
  fetchAllClasses,
} from '@/lib/supabase-server';
import { moderateContentWithGemini } from '@/lib/moderation';
import { PostCategory } from '@/types/database';

const TWO_HOURS_IN_MS = 2 * 60 * 60 * 1000;

const createPostSchema = z.object({
  category: z.enum(['lost', 'complaint', 'suggestion'] as const),
  body: z
    .string()
    .trim()
    .min(1, 'يرجى كتابة نص المشاركة.')
    .max(500, 'تجاوز النص الحد الأقصى المسموح به (500 حرف).'),
  authorName: z
    .string()
    .trim()
    .min(1, 'يرجى كتابة اسمك أو لقبك.'),
  requestAdminReview: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const rawCookie = request.cookies.get(COOKIE_NAME)?.value;
    const rawHeader = request.headers.get('x-device-token');
    const deviceId = verifyDeviceToken(rawCookie || rawHeader);

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    const posts = await fetchRankedPosts(category, deviceId);

    // Security Critical: Strip class_id, class_code, class_name from all public responses for non-admins
    const adminSession = getAuthenticatedAdmin(request);
    const sanitizedPosts = posts.map((post) => {
      if (!adminSession) {
        // Strip class_id, class_code, class_name
        const { class_id, class_code, class_name, ...safePost } = post;
        return safePost;
      }
      return post;
    });

    return NextResponse.json({ posts: sanitizedPosts });
  } catch (error) {
    console.error('Error fetching posts feed:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve posts feed' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const isDemoMode = process.env.DEMO_MODE === 'true';

    const rawCookie = request.cookies.get(COOKIE_NAME)?.value;
    const rawHeader = request.headers.get('x-device-token');
    let verifiedId = verifyDeviceToken(rawCookie || rawHeader);
    let device = verifiedId ? await fetchDeviceById(verifiedId) : null;

    let newSignedToken: string | null = null;
    // Auto-create/recover anonymous session if device was not found or token was missing/stale
    if (!device) {
      const userAgent = request.headers.get('user-agent') || '';
      const phoneModel = parseDeviceName(userAgent);
      const ipHash = hashIp(getClientIp(request));

      let autoClassId: string | null = null;
      if (isDemoMode) {
        const defaultClass = (await fetchClassByCode('1A')) || (await fetchAllClasses())[0];
        if (defaultClass) autoClassId = defaultClass.id;
      }

      device = await upsertDevice({
        id: verifiedId || undefined,
        classId: autoClassId,
        displayName: null,
        userAgent: phoneModel,
        ipHash: ipHash,
      });

      verifiedId = device.id;
      newSignedToken = signDeviceToken(device.id);
    }

    const deviceId = device.id;

    // Check if device is banned from posting
    if (!device.can_post) {
      return NextResponse.json(
        {
          error: 'blocked',
          message: device.block_reason
            ? `تم تعليق النشر لهذا الجهاز: ${device.block_reason}`
            : 'تم تعليق إمكانية النشر مؤقتاً لمخالفة ضوابط المجتمع المدرسي.',
          reason: device.block_reason || null,
        },
        { status: 403 }
      );
    }

    // Check school hours settings (manual override check, bypassed in DEMO_MODE)
    if (!isDemoMode) {
      const settings = await fetchSettingsMap();
      const hoursSetting = (settings.school_hours as { override?: string; open?: string; close?: string }) || {};
      if (hoursSetting.override === 'force_closed') {
        return NextResponse.json(
          {
            error: 'school_closed',
            message: 'لوحة المشاركات مغلقة حالياً بتوجيه من إدارة المدرسة.',
          },
          { status: 403 }
        );
      }
    }

    // Enforce 2-hour cooldown between posts per device (bypassed in DEMO_MODE)
    if (!isDemoMode) {
      const lastPostTime = await getDeviceLastPostTime(deviceId);
      if (lastPostTime) {
        const elapsedMs = Date.now() - lastPostTime.getTime();
        if (elapsedMs < TWO_HOURS_IN_MS) {
          const remainingSeconds = Math.ceil((TWO_HOURS_IN_MS - elapsedMs) / 1000);
          return NextResponse.json(
            {
              error: 'cooldown',
              remainingSeconds,
              message: `فترة تهدئة: يمكنك النشر مجدداً بعد ${Math.ceil(remainingSeconds / 60)} دقيقة.`,
            },
            { status: 429 }
          );
        }
      }
    }

    // Validate body payload with Zod
    let rawBody;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json({ error: 'invalid_json', message: 'بيانات غير صالحة.' }, { status: 400 });
    }

    const parseResult = createPostSchema.safeParse({
      ...rawBody,
      authorName: rawBody.authorName || device.display_name,
    });

    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0];
      return NextResponse.json(
        { error: 'validation_error', message: firstIssue?.message || 'بيانات غير صالحة' },
        { status: 400 }
      );
    }

    const { category, body, authorName, requestAdminReview } = parseResult.data;

    // Requirement 1: If device has no class bound, forbid posting with Arabic prompt (auto-bind in DEMO_MODE)
    let finalClassId = device.class_id;
    if (!finalClassId && isDemoMode) {
      const defaultClass = (await fetchClassByCode('1A')) || (await fetchAllClasses())[0];
      if (defaultClass) {
        finalClassId = defaultClass.id;
        await upsertDevice({ id: deviceId, classId: finalClassId });
      }
    }

    if (!finalClassId) {
      return NextResponse.json(
        { error: 'class_required', message: 'امسح الـ QR الموجود في فصلك عشان تقدر تنشر' },
        { status: 403 }
      );
    }

    // Update display name if changed
    if (authorName !== device.display_name) {
      await upsertDevice({ id: deviceId, displayName: authorName });
    }

    // If student explicitly requested human/admin review
    if (requestAdminReview) {
      const pendingPost = await createPostInDb({
        deviceId,
        classId: finalClassId,
        authorName,
        category: category as PostCategory,
        body,
        status: 'pending_review',
      });

      const res = NextResponse.json({
        success: true,
        pendingReview: true,
        post: pendingPost,
        message: 'تم إرسال مشاركتك لمراجعة إدارة المدرسة بناءً على طلبك.',
        token: newSignedToken || undefined,
      });
      if (newSignedToken) {
        res.cookies.set(COOKIE_NAME, newSignedToken, DEVICE_COOKIE_OPTIONS);
      }
      return res;
    }

    // AI & Local Moderation Check
    const moderation = await moderateContentWithGemini(body);

    // If AI reached rate limit, timed out, or requires human review -> send to pending_review!
    if (moderation.needsReview) {
      const pendingPost = await createPostInDb({
        deviceId,
        classId: finalClassId,
        authorName,
        category: category as PostCategory,
        body,
        status: 'pending_review',
      });

      const res = NextResponse.json({
        success: true,
        pendingReview: true,
        status: 'pending_review',
        post: pendingPost,
        message: 'تم إرسال مشاركتك لطابور مراجعة إدارة المدرسة لاعتمادها.',
        token: newSignedToken || undefined,
      });
      if (newSignedToken) {
        res.cookies.set(COOKIE_NAME, newSignedToken, DEVICE_COOKIE_OPTIONS);
      }
      return res;
    }

    if (!moderation.safe) {
      // Default: REJECT the post immediately! No post is created, nothing is published to the board.
      const res = NextResponse.json(
        {
          error: 'content_rejected',
          rejected: true,
          message: 'تم رفض نشر المشاركة لمخالفتها قواعد النشر',
          ruleBroken: 'استخدام ألفاظ مسيئة أو غير لائقة',
          reason: moderation.reason || 'تم رصد ألفاظ غير لائقة تخالف معايير الاحترام والآداب المدرسية.',
          token: newSignedToken || undefined,
        },
        { status: 422 }
      );
      if (newSignedToken) {
        res.cookies.set(COOKIE_NAME, newSignedToken, DEVICE_COOKIE_OPTIONS);
      }
      return res;
    }

    // Content is safe -> publish directly
    const newPost = await createPostInDb({
      deviceId,
      classId: finalClassId,
      authorName,
      category: category as PostCategory,
      body,
      status: 'published',
    });

    const adminSession = getAuthenticatedAdmin(request);
    let returnedPost: Partial<typeof newPost> = newPost;
    if (!adminSession) {
      const { class_id, class_code, class_name, ...safePost } = newPost;
      returnedPost = safePost;
    }

    const responsePayload = {
      success: true,
      pendingReview: false,
      status: 'published',
      post: returnedPost,
      message: 'تم تعليق ورقتك على اللوحة بنجاح!',
      token: newSignedToken || undefined,
    };

    const res = NextResponse.json(responsePayload);
    if (newSignedToken) {
      res.cookies.set(COOKIE_NAME, newSignedToken, DEVICE_COOKIE_OPTIONS);
    }
    return res;
  } catch (error) {
    console.error('Error creating post:', error);
    return NextResponse.json(
      { error: 'server_error', message: 'تعذر حفظ المشاركة، يرجى المحاولة لاحقاً.' },
      { status: 500 }
    );
  }
}
