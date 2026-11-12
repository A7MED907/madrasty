'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useDevice } from '@/context/DeviceContext';
import { PostCategory } from '@/types/database';
import { ThumbtackSvg } from '@/components/ThumbtackSvg';
import {
  ArrowRight,
  QrCode,
  ShieldAlert,
  Clock,
  AlertOctagon,
  Edit3,
  Shield,
} from 'lucide-react';

const categoryOptions: { key: PostCategory; label: string }[] = [
  { key: 'suggestion', label: 'اقتراحات' },
  { key: 'lost', label: 'مفقودات' },
  { key: 'complaint', label: 'شكاوى' },
];

const categoryThemes: Record<
  PostCategory,
  { label: string; bg: string; pinColor: string }
> = {
  lost: { label: 'مفقودات', bg: '#FCF5DC', pinColor: '#D48C2A' },
  complaint: { label: 'شكاوى', bg: '#F9E5DE', pinColor: '#C85A42' },
  suggestion: { label: 'اقتراحات', bg: '#E4EFE3', pinColor: '#5B6B3A' },
};

interface RejectionInfo {
  message: string;
  ruleBroken: string;
  reason: string;
}

export default function NewPostPage() {
  const router = useRouter();
  const { device, updateDisplayName, isLoading } = useDevice();

  const [category, setCategory] = useState<PostCategory>('suggestion');
  const [authorName, setAuthorName] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [rejectionInfo, setRejectionInfo] = useState<RejectionInfo | null>(null);
  const [adminReviewSubmitted, setAdminReviewSubmitted] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState<number | null>(null);

  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  // Initialize author name from device / localStorage
  useEffect(() => {
    if (device?.displayName) {
      setAuthorName(device.displayName);
    } else if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('madrasty_display_name');
      if (stored) setAuthorName(stored);
    }
  }, [device?.displayName]);

  // Live cooldown ticker
  useEffect(() => {
    if (cooldownSeconds === null || cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const activeCategoryTheme = categoryThemes[category] || categoryThemes.suggestion;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setRejectionInfo(null);

    if (!device?.hasBoundClass && !isDemoMode) {
      setErrorMessage('امسح رمز الـ QR الموجود في فصلك لتفعيل النشر');
      return;
    }

    const trimmedName = authorName.trim();
    if (!trimmedName) {
      setErrorMessage('يرجى كتابة اسمك أو لقبك');
      return;
    }

    const trimmedBody = body.trim();
    if (!trimmedBody) {
      setErrorMessage('يرجى كتابة محتوى الورقة');
      return;
    }

    if (trimmedBody.length > 500) {
      setErrorMessage('محتوى الورقة لا يمكن أن يتجاوز 500 حرف');
      return;
    }

    setSubmitting(true);

    try {
      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('madrasty_device_token') : null;
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(storedToken ? { 'x-device-token': storedToken } : {}),
        },
        body: JSON.stringify({
          category,
          authorName: trimmedName,
          body: trimmedBody,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        updateDisplayName(trimmedName);

        if (data.token && typeof window !== 'undefined') {
          localStorage.setItem('madrasty_device_token', data.token);
        }

        setSuccessMessage('تم تعليق ورقتك على اللوحة بنجاح!');
        setBody(''); // Reset post text immediately on success
        setTimeout(() => {
          router.push('/');
        }, 600);
      } else if (res.status === 422 && data.rejected) {
        // Red rejection screen: content broke the rules
        setRejectionInfo({
          message: data.message || 'تم رفض نشر المشاركة لمخالفتها قواعد النشر',
          ruleBroken: data.ruleBroken || 'استخدام ألفاظ مسيئة أو غير لائقة',
          reason: data.reason || 'تم رصد ألفاظ غير لائقة تخالف معايير الاحترام والآداب المدرسية.',
        });
      } else if (res.status === 429 && data.remainingSeconds) {
        setCooldownSeconds(data.remainingSeconds);
        setErrorMessage(data.message || 'يجب الانتظار قبل نشر مشاركة جديدة');
      } else if (data.error === 'class_required') {
        setErrorMessage('امسح رمز الـ QR الموجود في فصلك لتفعيل النشر');
      } else if (res.status === 401) {
        setErrorMessage('تعذر إكمال النشر حالياً، يرجى تحديث الصفحة والمحاولة مجدداً.');
      } else {
        setErrorMessage(data.message || 'حدث خطأ أثناء نشر المشاركة');
      }
    } catch (err) {
      console.error('Error submitting post:', err);
      setErrorMessage('تعذر الاتصال بالخادم، تأكد من اتصال الإنترنت');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestAdminReview = async () => {
    const trimmedName = authorName.trim();
    const trimmedBody = body.trim();
    if (!trimmedBody) return;

    setSubmittingReview(true);
    setErrorMessage(null);

    try {
      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('madrasty_device_token') : null;
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(storedToken ? { 'x-device-token': storedToken } : {}),
        },
        body: JSON.stringify({
          category,
          authorName: trimmedName,
          body: trimmedBody,
          requestAdminReview: true,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setBody('');
        setRejectionInfo(null);
        setAdminReviewSubmitted(true);
      } else {
        setErrorMessage(data.message || 'تعذر إرسال الطلب، يرجى المحاولة لاحقاً');
      }
    } catch (err) {
      console.error('Error submitting admin review request:', err);
      setErrorMessage('تعذر الاتصال بالخادم');
    } finally {
      setSubmittingReview(false);
    }
  };

  const formatCooldown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (isLoading) {
    return (
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-12 text-center text-[#6E6A61] font-display text-lg">
        جارٍ التحقق من الجلسة...
      </main>
    );
  }

  // 1. Red Rejection State: Post rejected for breaking rules
  if (rejectionInfo) {
    return (
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-6 pb-12">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            onClick={() => {
              setBody('');
              setRejectionInfo(null);
            }}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6E6A61] hover:text-[#2B2A26] transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للوحة</span>
          </Link>
          <div className="w-16" />
        </div>

        <div className="rounded-3xl bg-[#FDF2F0] border-2 border-[#E0654B]/30 p-6 sm:p-8 text-center shadow-sm">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#E0654B]/15 text-[#E0654B] flex items-center justify-center">
            <AlertOctagon className="w-8 h-8" />
          </div>

          <h2 className="font-display text-2xl sm:text-3xl text-[#C94A30] font-bold mb-3">
            {rejectionInfo.message}
          </h2>

          <div className="mb-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#E0654B]/10 border border-[#E0654B]/20 text-[#C94A30] text-sm font-bold">
            <span>نوع المخالفة:</span>
            <span>{rejectionInfo.ruleBroken}</span>
          </div>

          <p className="text-sm text-[#4A4740] leading-relaxed mb-6 max-w-md mx-auto">
            {rejectionInfo.reason}
          </p>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setRejectionInfo(null)}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#5B6B3A] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#4A582E] transition-colors shadow-xs"
            >
              <Edit3 className="w-4 h-4" />
              <span>تعديل المشاركة</span>
            </button>

            <button
              type="button"
              onClick={handleRequestAdminReview}
              disabled={submittingReview}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl border border-[#D8CFC0] bg-white text-[#2B2A26] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FAF7F0] transition-colors disabled:opacity-50"
            >
              <Shield className="w-4 h-4 text-[#5B6B3A]" />
              <span>{submittingReview ? 'جارٍ إرسال الطلب...' : 'طلب مراجعة من الإدارة'}</span>
            </button>

            <Link
              href="/"
              onClick={() => {
                setBody('');
                setRejectionInfo(null);
              }}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl text-[#6E6A61] hover:text-[#2B2A26] font-semibold text-sm inline-flex items-center justify-center transition-colors"
            >
              إلغاء والعودة
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // 2. Admin Review Confirmed State
  if (adminReviewSubmitted) {
    return (
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-6 pb-12">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6E6A61] hover:text-[#2B2A26] transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للوحة</span>
          </Link>
          <div className="w-16" />
        </div>

        <div className="rounded-3xl bg-[#FAF7F0] border border-[#D8CFC0] p-8 text-center shadow-sm">
          <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-[#5B6B3A]/15 text-[#5B6B3A] flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl text-[#2B2A26] mb-3">
            تم إرسال المشاركة لمراجعة الإدارة
          </h2>
          <p className="text-sm text-[#6E6A61] leading-relaxed mb-6 max-w-md mx-auto">
            بناءً على طلبك، ستتم مراجعة مشاركتك من قبل إدارة المدرسة للتأكد من ملاءمتها لقواعد المجتمع المدرسي قبل نشرها على اللوحة.
          </p>
          <Link
            href="/"
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#5B6B3A] text-white font-semibold text-sm inline-flex items-center justify-center hover:bg-[#4A582E] transition-colors"
          >
            العودة إلى اللوحة الرئيسية
          </Link>
        </div>
      </main>
    );
  }

  // 3. Unbound Class State (bypassed in DEMO_MODE)
  if (!device?.hasBoundClass && !isDemoMode) {
    return (
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-6 pb-12">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6E6A61] hover:text-[#2B2A26] transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للوحة</span>
          </Link>
          <div className="w-16" />
        </div>

        <div className="rounded-3xl bg-[#FAF7F0] border border-[#D8CFC0] p-8 text-center shadow-sm">
          <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-[#5B6B3A]/15 text-[#5B6B3A] flex items-center justify-center">
            <QrCode className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl text-[#2B2A26] mb-2">
            امسح رمز الـ QR لفصلك
          </h2>
          <p className="text-sm text-[#6E6A61] leading-relaxed mb-6 max-w-md mx-auto">
            للنشر على لوحة المدرسة، يجب أولاً مسح رمز الاستجابة السريعة (QR) الملصق في فصلك لربط الجهاز بالفصل المدرسي.
          </p>
          <Link
            href="/"
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#5B6B3A] text-white font-semibold text-sm inline-flex items-center justify-center hover:bg-[#4A582E] transition-colors"
          >
            العودة للوحة
          </Link>
        </div>
      </main>
    );
  }

  const isBlocked = device && device.canPost === false;

  // 4. Blocked Device State
  if (isBlocked) {
    return (
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-6 pb-12">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6E6A61] hover:text-[#2B2A26] transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للوحة</span>
          </Link>
          <div className="w-16" />
        </div>

        <div className="rounded-3xl bg-[#F9E5DE] border border-[#D8CFC0] p-8 text-center shadow-sm">
          <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-[#E0654B]/15 text-[#E0654B] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl text-[#2B2A26] mb-3">
            تم تقييد النشر مؤقتاً لهذا الجهاز
          </h2>
          {device?.blockReason ? (
            <div className="my-5 p-4 rounded-2xl bg-white/80 border border-[#E0654B]/25 text-right max-w-md mx-auto shadow-xs">
              <span className="block text-xs font-bold text-[#E0654B] mb-1.5">سبب تقييد النشر من الإدارة:</span>
              <p className="text-sm font-medium text-[#2B2A26] leading-relaxed break-words">
                {device.blockReason}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#6E6A61] leading-relaxed mb-6 max-w-md mx-auto">
              تم إيقاف صلاحية النشر لهذا الجهاز من قبل إدارة المدرسة لمخالفة ضوابط النشر. إذا كنت ترى أن هذا الإجراء تم عن طريق الخطأ، يرجى مراجعة إدارة المدرسة.
            </p>
          )}
          <Link
            href="/"
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#5B6B3A] text-white font-semibold text-sm inline-flex items-center justify-center hover:bg-[#4A582E] transition-colors"
          >
            العودة للوحة
          </Link>
        </div>
      </main>
    );
  }

  // 5. Active Cooldown State (bypassed in DEMO_MODE)
  if (cooldownSeconds !== null && cooldownSeconds > 0 && !isDemoMode) {
    return (
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-6 pb-12">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6E6A61] hover:text-[#2B2A26] transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للوحة</span>
          </Link>
          <div className="w-16" />
        </div>

        <div className="rounded-3xl bg-[#FAF7F0] border border-[#D8CFC0] p-8 text-center shadow-sm">
          <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-[#5B6B3A]/15 text-[#5B6B3A] flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl text-[#2B2A26] mb-2">
            مهلة الانتظار بين المشاركات
          </h2>
          <p className="text-sm text-[#6E6A61] leading-relaxed mb-6 max-w-md mx-auto">
            لإتاحة الفرصة للجميع وتنظيم محتوى اللوحة، يمكنك نشر مشاركة جديدة بعد انتهاء الوقت التالي:
          </p>
          <div className="inline-block rounded-2xl bg-[#F6F1E7] border border-[#D8CFC0] px-6 py-3 font-bold text-lg text-[#5B6B3A] tabular-nums mb-6">
            {formatCooldown(cooldownSeconds)}
          </div>
          <div>
            <Link
              href="/"
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#5B6B3A] text-white font-semibold text-sm inline-flex items-center justify-center hover:bg-[#4A582E] transition-colors"
            >
              العودة للوحة
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-6 pb-12">
      {/* Top Header */}
      <div className="flex items-center justify-between mb-6">
        <Link
          href="/"
          onClick={() => setBody('')}
          className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6E6A61] hover:text-[#2B2A26] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة للوحة</span>
        </Link>
        <h1 className="font-display text-2xl sm:text-3xl text-[#2B2A26]">
          أضف ورقة جديدة
        </h1>
        <div className="w-16" />
      </div>

      <form
        onSubmit={handleSubmit}
        style={{ backgroundColor: activeCategoryTheme.bg }}
        className="relative rounded-3xl border border-[#D8CFC0] p-6 sm:p-8 pt-10 shadow-sm transition-colors duration-200"
      >
        <div className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2">
          <ThumbtackSvg color={activeCategoryTheme.pinColor} className="w-8 h-8" />
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div role="alert" className="mb-5 rounded-2xl bg-[#E0654B]/15 border border-[#E0654B] px-4 py-3 text-sm font-semibold text-[#2B2A26]">
            {errorMessage}
          </div>
        )}

        {/* Success Banner */}
        {successMessage && (
          <div role="status" className="mb-5 rounded-2xl bg-[#5B6B3A]/15 border border-[#5B6B3A] px-4 py-3 text-sm font-semibold text-[#2B2A26]">
            {successMessage}
          </div>
        )}

        {/* 3-Column Category Selector */}
        <div className="mb-5">
          <label className="block text-sm font-bold text-[#2B2A26] mb-2.5">اختر القسم</label>
          <div className="grid grid-cols-3 gap-2.5">
            {categoryOptions.map((item) => {
              const selected = category === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setCategory(item.key)}
                  aria-pressed={selected}
                  className={`min-h-[48px] px-3 py-2.5 rounded-2xl border text-sm sm:text-base font-bold transition-all whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-[#5B6B3A] text-white border-[#5B6B3A] shadow-xs'
                      : 'bg-[#FAF7F0]/90 text-[#2B2A26] border-[#D8CFC0] hover:bg-[#FAF7F0]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Author Name Input */}
        <div className="mb-5">
          <label htmlFor="author-name-input" className="block text-sm font-bold text-[#2B2A26] mb-2">اسمك (سيظهر على الورقة)</label>
          <input
            id="author-name-input"
            type="text"
            required
            maxLength={40}
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="اكتب اسمك أو لقبك هنا..."
            className="w-full min-h-[48px] rounded-2xl bg-[#FAF7F0] border border-[#D8CFC0] px-4 py-2.5 text-base text-[#2B2A26] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#5B6B3A]"
          />
        </div>

        {/* Body Textarea (Max 500 chars) */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="post-body-textarea" className="text-sm font-bold text-[#2B2A26]">محتوى الورقة</label>
            <span className="text-xs font-semibold text-[#6E6A61] tabular-nums">{500 - body.length} حرف متبقي</span>
          </div>
          <textarea
            id="post-body-textarea"
            required
            rows={5}
            maxLength={500}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="اكتب ما يدور في ذهنك بوضوح واحترام..."
            className="w-full rounded-2xl bg-[#FAF7F0] border border-[#D8CFC0] p-4 text-base sm:text-lg text-[#2B2A26] placeholder:text-[#8C867A] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#5B6B3A]"
          />
        </div>

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={submitting || Boolean(isBlocked) || Boolean(cooldownSeconds)}
          className="w-full min-h-[52px] rounded-2xl bg-[#5B6B3A] text-white font-display text-lg tracking-wide hover:bg-[#4A582E] active:scale-[0.99] transition-all disabled:opacity-60"
        >
          {submitting ? 'جاري تعليق الورقة...' : 'علّق الورقة على اللوحة'}
        </button>
      </form>
    </main>
  );
}
