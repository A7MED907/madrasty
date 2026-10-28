import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { COOKIE_NAME, verifyDeviceToken } from '@/lib/device-auth';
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
    .min(1, 'يرجى كتابة اسمك أو لقبك.')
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
    const rawCookie = request.cookies.get(COOKIE_NAME)?.value;
    const rawHeader = request.headers.get('x-device-token');
    const deviceId = verifyDeviceToken(rawCookie || rawHeader);

    if (!deviceId) {
      return NextResponse.json(
        { error: 'unauthorized', message: 'جلسة الجهاز غير صالحة. يرجى تحديث الصفحة.' },
        { status: 401 }
      );
    }

    const device = await fetchDeviceById(deviceId);
    if (!device) {
      return NextResponse.json(
        { error: 'unauthorized', message: 'لم يتم العثور على هوية هذا الجهاز.' },
        { status: 401 }
      );
    }

    // Check if device is banned from posting
    if (!device.can_post) {
      return NextResponse.json(
        {
          error: 'blocked',
          message: 'تم تعليق إمكانية النشر لهذا الجهاز مؤقتاً لمخالفة ضوابط المجتمع المدرسي.',
        },
        { status: 403 }
      );
    }

    const isDemoMode = process.env.DEMO_MODE === 'true';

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

    const { category, body, authorName } = parseResult.data;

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

    // AI & Local Moderation Check
    const moderation = await moderateContentWithGemini(body);
    const postStatus = moderation.safe ? 'published' : 'pending_review';

    // Create post in database
    const newPost = await createPostInDb({
      deviceId,
      classId: finalClassId,
      authorName,
      category: category as PostCategory,
      body,
      status: postStatus,
    });

    const adminSession = getAuthenticatedAdmin(request);
    let returnedPost: Partial<typeof newPost> = newPost;
    if (!adminSession) {
      const { class_id, class_code, class_name, ...safePost } = newPost;
      returnedPost = safePost;
    }

    if (!moderation.safe) {
      return NextResponse.json({
        success: true,
        pendingReview: true,
        status: 'pending_review',
        post: returnedPost,
        message: 'احنا عملنا غلطة؟ لو بوستك سليم، هتتم مراجعته من الإدارة',
        reason: moderation.reason,
      });
    }

    return NextResponse.json({
      success: true,
      pendingReview: false,
      status: 'published',
      post: returnedPost,
      message: 'تم نشر مشاركتك بنجاح على لوحة المدرسة',
    });
  } catch (error) {
    console.error('Error creating post:', error);
    return NextResponse.json(
      { error: 'server_error', message: 'تعذر حفظ المشاركة، يرجى المحاولة لاحقاً.' },
      { status: 500 }
    );
  }
}
