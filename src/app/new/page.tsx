'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useDevice } from '@/context/DeviceContext';
import { PostCategory } from '@/types/database';
import { t } from '@/lib/i18n';
import CooldownTimer from '@/components/CooldownTimer';
import Pushpin from '@/components/Pushpin';
import {
  Search,
  AlertCircle,
  Lightbulb,
  Send,
  Loader2,
  ShieldAlert,
  ArrowRight,
  User,
  Check,
  QrCode,
} from 'lucide-react';

export default function NewPostPage() {
  const router = useRouter();
  const { device, updateDisplayName, isLoading } = useDevice();

  const [category, setCategory] = useState<PostCategory>('suggestion');
  const [authorName, setAuthorName] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState<number | null>(null);

  // Initialize author name from device / localStorage
  useEffect(() => {
    if (device?.displayName) {
      setAuthorName(device.displayName);
    } else if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('madrasty_display_name');
      if (stored) setAuthorName(stored);
    }
  }, [device?.displayName]);

  const categories: {
    id: PostCategory;
    label: string;
    description: string;
    icon: typeof Search;
    bg: string;
    border: string;
    activeRing: string;
    text: string;
  }[] = [
    {
      id: 'suggestion',
      label: t.categories.suggestion,
      description: t.categories.descriptions.suggestion,
      icon: Lightbulb,
      bg: 'bg-[#EFF6EC]',
      border: 'border-[#D1E5CC]',
      activeRing: 'ring-[#5B6B3A]',
      text: 'text-[#446636]',
    },
    {
      id: 'lost',
      label: t.categories.lost,
      description: t.categories.descriptions.lost,
      icon: Search,
      bg: 'bg-[#FFF8DB]',
      border: 'border-[#F3E5A5]',
      activeRing: 'ring-[#D49228]',
      text: 'text-[#84681A]',
    },
    {
      id: 'complaint',
      label: t.categories.complaint,
      description: t.categories.descriptions.complaint,
      icon: AlertCircle,
      bg: 'bg-[#FCECE6]',
      border: 'border-[#F7D2C4]',
      activeRing: 'ring-[#E0654B]',
      text: 'text-[#964028]',
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
    if (!device?.hasBoundClass && !isDemoMode) {
      setErrorMessage(t.classes.scanQrPrompt);
      return;
    }

    const trimmedName = authorName.trim();
    if (!trimmedName) {
      setErrorMessage(t.post.mustEnterName);
      return;
    }

    const trimmedBody = body.trim();
    if (!trimmedBody) {
      setErrorMessage(t.post.mustEnterBody);
      return;
    }

    if (trimmedBody.length > 500) {
      setErrorMessage(t.post.bodyTooLong);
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

        if (data.pendingReview) {
          setWarningMessage(data.message || t.post.moderationWarning);
          setTimeout(() => {
            router.push('/');
          }, 2500);
        } else {
          setSuccessMessage(t.post.successMessage);
          setTimeout(() => {
            router.push('/');
          }, 500);
        }
      } else if (res.status === 429 && data.remainingSeconds) {
        setCooldownSeconds(data.remainingSeconds);
        setErrorMessage(data.message || t.post.cooldownDescription);
      } else if (data.error === 'class_required') {
        setErrorMessage(t.classes.scanQrPrompt);
      } else if (res.status === 401) {
        setErrorMessage('تعذر إكمال النشر حالياً، يرجى تحديث الصفحة والمحاولة مجدداً.');
      } else {
        setErrorMessage(data.message || t.errors.general);
      }
    } catch (err) {
      console.error('Error submitting post:', err);
      setErrorMessage(t.errors.network);
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-[#6E6B63] font-display text-base">
        جارٍ التحقق من الجلسة...
      </div>
    );
  }

  // Requirement 1: If device is not bound to a class, only show the QR prompt message (bypassed in DEMO_MODE)
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  if (!device?.hasBoundClass && !isDemoMode) {
    return (
      <div className="space-y-5 pb-8">
        <div className="flex items-center justify-between border-b border-[#2B2A26]/8 pb-3">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#6E6B63] hover:text-[#2B2A26] transition"
          >
            <ArrowRight className="h-4 w-4" />
            <span>العودة للوحة</span>
          </Link>
          <h1 className="font-display text-xl text-[#2B2A26]">
            {t.post.createNewTitle}
          </h1>
          <div className="w-12" />
        </div>

        <div className="relative flex flex-col items-center justify-center rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-8 sm:p-10 text-center paper-shadow">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
            <Pushpin color="amber" />
          </div>

          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5B6B3A]/10 text-[#5B6B3A] mb-4">
            <QrCode className="h-8 w-8" />
          </div>

          <h2 className="font-display text-xl sm:text-2xl text-[#2B2A26] mb-2 leading-relaxed">
            امسح الـ QR الموجود في فصلك عشان تقدر تنشر
          </h2>

          <p className="text-xs text-[#6E6B63] max-w-sm leading-relaxed mb-6">
            للحفاظ على خصوصية وأمان اللوحة المدرسية، يتم تفعيل إمكانية النشر فقط عند مسح رمز الـ QR الخاص بفصلك الدراسي. يمكنك مواصلة القراءة والإعجاب بحرية.
          </p>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#5B6B3A] px-6 py-3 text-sm font-display text-white shadow-sm hover:bg-[#47542C] transition active:scale-95"
          >
            <ArrowRight className="h-4 w-4" />
            <span>العودة للوحة المشاركات</span>
          </Link>
        </div>
      </div>
    );
  }

  const isBlocked = device && device.canPost === false;

  return (
    <div className="space-y-5 pb-8">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-[#2B2A26]/8 pb-3">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-xs font-semibold text-[#6E6B63] hover:text-[#2B2A26] transition"
        >
          <ArrowRight className="h-4 w-4" />
          <span>العودة للوحة</span>
        </Link>
        <h1 className="font-display text-xl text-[#2B2A26]">
          {t.post.createNewTitle}
        </h1>
        <div className="w-12" />
      </div>

      {/* Blocked Device Polite Notice */}
      {isBlocked && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#E0654B]/30 bg-[#FCECE6] p-4 text-[#964028] paper-shadow">
          <ShieldAlert className="h-5 w-5 shrink-0 text-[#E0654B] mt-0.5" />
          <div>
            <h4 className="font-display text-base text-[#2B2A26]">
              {t.post.blockedNoticeTitle}
            </h4>
            <p className="mt-1 text-xs text-[#964028] leading-relaxed">
              {t.post.blockedNoticeDescription}
            </p>
          </div>
        </div>
      )}

      {/* Live Cooldown Countdown (bypassed in DEMO_MODE) */}
      {cooldownSeconds !== null && !isDemoMode && (
        <CooldownTimer
          remainingSeconds={cooldownSeconds}
          onFinish={() => setCooldownSeconds(null)}
        />
      )}

      {/* Form Pinned Note */}
      <div className="relative rounded-3xl border border-[#2B2A26]/10 bg-white/90 p-6 sm:p-7 paper-shadow">
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
          <Pushpin color="coral" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Category Picker */}
          <div>
            <label className="block font-display text-base text-[#2B2A26] mb-2">
              {t.post.categoryLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {categories.map((item) => {
                const Icon = item.icon;
                const isSelected = category === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`flex flex-col items-start p-3.5 rounded-2xl border text-right transition active:scale-[0.98] ${
                      isSelected
                        ? `${item.bg} ${item.border} ring-2 ${item.activeRing} paper-shadow`
                        : 'border-[#2B2A26]/10 bg-white/60 text-[#6E6B63] hover:border-[#2B2A26]/20 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2">
                        <Icon className={`h-4 w-4 ${item.text}`} />
                        <span className="font-display text-sm font-bold text-[#2B2A26]">
                          {item.label}
                        </span>
                      </div>
                      {isSelected && (
                        <div className="flex h-4 w-4 items-center justify-center rounded-full bg-[#5B6B3A] text-white">
                          <Check className="h-2.5 w-2.5" />
                        </div>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-[#6E6B63] line-clamp-1">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Author Name */}
          <div>
            <label className="block font-display text-base text-[#2B2A26] mb-1.5">
              {t.post.nameLabel} <span className="text-[#E0654B]">*</span>
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#6E6B63]">
                <User className="h-4 w-4" />
              </div>
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={t.post.namePlaceholder}
                maxLength={40}
                className="w-full rounded-2xl border border-[#2B2A26]/12 bg-[#F6F1E7]/50 py-3 pr-10 pl-4 text-sm text-[#2B2A26] placeholder-[#6E6B63]/60 focus:border-[#5B6B3A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#5B6B3A]"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#6E6B63]">
              {t.post.nameHint}
            </p>
          </div>

          {/* Post Body (Text only, max 500 chars) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block font-display text-base text-[#2B2A26]">
                {t.post.bodyLabel} <span className="text-[#E0654B]">*</span>
              </label>
              <span
                className={`font-mono text-xs ${
                  body.length > 480
                    ? 'text-[#E0654B] font-bold'
                    : 'text-[#6E6B63]'
                }`}
              >
                {body.length} / 500 {t.post.charCount}
              </span>
            </div>

            <textarea
              required
              rows={5}
              maxLength={500}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t.post.bodyPlaceholder}
              className="w-full rounded-2xl border border-[#2B2A26]/12 bg-[#F6F1E7]/50 p-4 text-[16px] leading-[1.8] text-[#2B2A26] placeholder-[#6E6B63]/60 focus:border-[#5B6B3A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#5B6B3A]"
            />
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div className="rounded-2xl border border-[#E0654B]/30 bg-[#FCECE6] p-3.5 text-xs font-semibold text-[#964028]">
              {errorMessage}
            </div>
          )}

          {/* Success Alert */}
          {successMessage && (
            <div className="rounded-2xl border border-[#5B6B3A]/30 bg-[#EFF6EC] p-3.5 text-xs font-semibold text-[#446636]">
              {successMessage}
            </div>
          )}

          {/* Pending Review Notice Alert */}
          {warningMessage && (
            <div className="rounded-2xl border border-[#D49228]/40 bg-[#FFF8DB] p-4 text-xs font-semibold text-[#8C5A0A] space-y-1 paper-shadow">
              <p className="font-display text-sm text-[#2B2A26] font-bold">
                {warningMessage}
              </p>
              <p className="text-[11px] text-[#6E6B63] leading-relaxed">
                تم حفظ مشاركتك بأمان في طابور مراجعة إدارة المدرسة، وسيتم نشرها فور اعتمادها للتأكد من ملاءمتها للمجتمع المدرسي.
              </p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting || Boolean(isBlocked) || Boolean(cooldownSeconds)}
            className={`w-full flex items-center justify-center gap-2.5 rounded-2xl py-3.5 min-h-[48px] text-sm font-display tracking-wider shadow-md transition active:scale-[0.98] ${
              isBlocked || cooldownSeconds
                ? 'bg-[#2B2A26]/20 text-[#6E6B63] cursor-not-allowed'
                : 'bg-[#5B6B3A] text-white hover:bg-[#47542C]'
            }`}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t.post.publishing}</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>{t.post.submitButton}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
