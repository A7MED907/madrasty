'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Post, PostCategory } from '@/types/database';
import { formatRelativeTimeArabic } from '@/lib/format-time';
import { useAdmin } from '@/context/AdminContext';
import { ThumbtackSvg } from './ThumbtackSvg';
import {
  Heart,
  MoreVertical,
  CheckCircle2,
  RotateCcw,
  Trash2,
  Ban,
  Unlock,
} from 'lucide-react';

interface PostCardProps {
  post: Post;
  onLikeChange?: (postId: string, liked: boolean, count: number) => void;
  onResolvedToggle?: (postId: string, newResolvedAt: string | null) => void;
  onPostDelete?: (postId: string) => void;
  onBoost?: (postId: string, newCount: number) => void;
}

/**
 * FNV-1a hash — great avalanche for deterministic tilt & pin offsets.
 */
function hashId(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function getCardRotationDeg(postId: string): number {
  const hash = hashId(postId);
  const normalized = ((hash >>> 0) % 3001) / 1000 - 1.5; // [-1.5, +1.5]
  return Math.round(normalized * 100) / 100;
}

function getPinOffsetX(id: string): number {
  const h = hashId(id + '_pinX');
  return (h % 25) - 12; // -12 to +12
}

function getPinTilt(id: string): number {
  const h = hashId(id + '_pinT');
  return (h % 31) - 15; // -15 to +15
}

const CATEGORY_META: Record<
  PostCategory,
  { label: string; bg: string; pinColor: string }
> = {
  lost: { label: 'مفقودات', bg: '#FCF5DC', pinColor: '#D48C2A' },
  complaint: { label: 'شكاوى', bg: '#F9E5DE', pinColor: '#C85A42' },
  suggestion: { label: 'اقتراحات', bg: '#E4EFE3', pinColor: '#5B6B3A' },
};

export default function PostCard({
  post,
  onLikeChange,
  onResolvedToggle,
  onPostDelete,
  onBoost,
}: PostCardProps) {
  const { isAdmin } = useAdmin();
  const [isLiked, setIsLiked] = useState<boolean>(post.is_liked_by_me || false);
  const [likesCount, setLikesCount] = useState<number>(post.likes_count || 0);
  const [resolvedAt, setResolvedAt] = useState<string | null>(post.resolved_at || null);
  const [bouncing, setBouncing] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isBoosting, setIsBoosting] = useState(false);

  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  useEffect(() => {
    setLikesCount(post.likes_count || 0);
  }, [post.likes_count]);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  const meta = CATEGORY_META[post.category] || CATEGORY_META.suggestion;
  const rotationAngle = getCardRotationDeg(post.id);
  const pinOffsetX = getPinOffsetX(post.id);
  const pinTilt = getPinTilt(post.id);
  const isResolved = Boolean(resolvedAt);

  const handleToggleLike = async () => {
    const nextLiked = !isLiked;
    const nextCount = nextLiked ? likesCount + 1 : Math.max(0, likesCount - 1);
    setIsLiked(nextLiked);
    setLikesCount(nextCount);
    setBouncing(true);
    setTimeout(() => setBouncing(false), 220);

    if (onLikeChange) {
      onLikeChange(post.id, nextLiked, nextCount);
    }

    try {
      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('madrasty_device_token') : null;
      const res = await fetch(`/api/posts/${post.id}/like`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(storedToken ? { 'x-device-token': storedToken } : {}),
        },
      });

      if (res.ok) {
        const data = await res.json();
        setIsLiked(data.liked);
        setLikesCount(data.likesCount);
      } else {
        setIsLiked(!nextLiked);
        setLikesCount(likesCount);
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
      setIsLiked(!nextLiked);
      setLikesCount(likesCount);
    }
  };

  const handleToggleResolved = async () => {
    setIsMenuOpen(false);
    const nextResolved = !isResolved;
    try {
      const res = await fetch(`/api/admin/posts/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolved: nextResolved }),
      });
      if (res.ok) {
        const data = await res.json();
        setResolvedAt(data.resolved_at);
        onResolvedToggle?.(post.id, data.resolved_at);
      }
    } catch (err) {
      console.error('Failed to toggle resolved:', err);
    }
  };

  const handleDeletePost = async () => {
    if (!confirm('هل أنت متأكد من رغبتك في حذف هذا المنشور؟ لا يمكن التراجع عن هذه الخطوة.')) return;
    setIsMenuOpen(false);
    try {
      const res = await fetch(`/api/admin/posts/${post.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        onPostDelete?.(post.id);
      }
    } catch (err) {
      console.error('Failed to delete post:', err);
    }
  };

  const handleToggleBlockDevice = async () => {
    if (!post.device_id) return;
    if (!confirm('هل أنت متأكد من تعديل حالة حظر هذا الجهاز؟')) return;
    setIsMenuOpen(false);
    try {
      await fetch(`/api/admin/devices/${post.device_id}/toggle-block`, {
        method: 'POST',
      });
      alert('تم تحديث حالة الجهاز بنجاح');
    } catch (err) {
      console.error('Failed to toggle device block:', err);
    }
  };

  const handleDemoBoost = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isBoosting) return;
    setIsBoosting(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/demo-boost`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        setLikesCount(data.likesCount);
        onBoost?.(post.id, data.likesCount);
      }
    } catch (err) {
      console.error('Failed to boost post in demo mode:', err);
    } finally {
      setIsBoosting(false);
    }
  };

  return (
    <article
      style={{
        backgroundColor: meta.bg,
        '--tilt': `${rotationAngle}deg`,
        transform: `rotate(${rotationAngle}deg)`,
      } as React.CSSProperties}
      className={`relative rounded-2xl border border-[#D8CFC0] p-5 pt-7 shadow-sm transition-transform duration-150 ${
        isResolved ? 'opacity-80' : ''
      }`}
    >
      {/* Top Centered Round Thumbtack with slight natural offset and tilt */}
      <div
        className="pointer-events-none absolute -top-3 z-20"
        style={{
          left: `calc(50% + ${pinOffsetX}px)`,
          transform: `translateX(-50%) rotate(${pinTilt}deg)`,
        }}
      >
        <ThumbtackSvg color={meta.pinColor} className="w-7 h-7" />
      </div>

      {/* Top Row: Clean Unboxed Metadata + Admin 3-Dots Menu */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#5C584F]">
          <span className="font-semibold text-[#2B2A26]">{meta.label}</span>
          <span aria-hidden="true">·</span>
          <span>{formatRelativeTimeArabic(post.created_at)}</span>

          {isResolved && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#5B6B3A]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>تم الحل</span>
              </span>
            </>
          )}

          {/* SECURITY CRITICAL: Class code rendered ONLY when isAdmin is true */}
          {isAdmin && post.class_code && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-bold text-[#2B2A26] underline decoration-[#5B6B3A]">
                فصل {post.class_code}
              </span>
            </>
          )}
        </div>

        {/* Admin-Only Vertical Three-Dots Menu */}
        {isAdmin && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className="min-h-[44px] min-w-[44px] -my-2 -ml-2 flex items-center justify-center rounded-xl text-[#2B2A26] hover:bg-black/5 transition-colors"
              aria-label="إجراءات الإدارة"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {isMenuOpen && (
              <div
                role="menu"
                className="absolute left-0 top-10 z-30 w-48 rounded-xl bg-[#FAF7F0] border border-[#D8CFC0] shadow-lg py-1.5 text-right"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleToggleResolved}
                  className="w-full min-h-[44px] px-4 py-2 text-sm text-[#2B2A26] hover:bg-[#EFE9DA] flex items-center gap-2.5 transition-colors"
                >
                  {isResolved ? (
                    <>
                      <RotateCcw className="w-4 h-4 text-[#5B6B3A]" />
                      <span>إلغاء علامة المحلول</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#5B6B3A]" />
                      <span>تحديد كمحلول</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleDeletePost}
                  className="w-full min-h-[44px] px-4 py-2 text-sm text-[#B83B2A] hover:bg-[#F9E5DE] flex items-center gap-2.5 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>حذف المنشور</span>
                </button>

                {post.device_id && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleToggleBlockDevice}
                    className="w-full min-h-[44px] px-4 py-2 text-sm text-[#2B2A26] hover:bg-[#EFE9DA] flex items-center gap-2.5 transition-colors"
                  >
                    {post.device_blocked ? (
                      <>
                        <Unlock className="w-4 h-4 text-[#5B6B3A]" />
                        <span>فك حظر الجهاز</span>
                      </>
                    ) : (
                      <>
                        <Ban className="w-4 h-4 text-[#E0654B]" />
                        <span>حظر الجهاز من النشر</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Post Body */}
      <p className="text-[#2B2A26] text-base sm:text-lg leading-relaxed whitespace-pre-wrap break-words mb-4 select-text">
        {post.body}
      </p>

      {/* Bottom Footer: Author Name & Coral Like Button (+ Demo-only +10 Button) */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/10">
        <span className="text-sm font-semibold text-[#4A4740] truncate max-w-[60%]">
          {post.author_name}
        </span>

        <div className="flex items-center gap-2">
          {isDemoMode && (
            <button
              type="button"
              onClick={handleDemoBoost}
              disabled={isBoosting}
              className="min-h-[44px] px-2.5 py-1.5 rounded-xl border border-[#5B6B3A]/30 bg-[#E4EFE3] text-[#5B6B3A] hover:bg-[#D5E6D3] transition-all active:scale-95 text-xs font-mono font-bold whitespace-nowrap shrink-0 disabled:opacity-50"
              title="زيادة 10 تفاعلات (وضع العرض)"
            >
              +10
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleLike}
            aria-pressed={isLiked}
            className={`min-h-[44px] px-3.5 py-1.5 rounded-xl border transition-transform duration-150 flex items-center gap-1.5 text-sm font-bold tabular-nums whitespace-nowrap shrink-0 ${
              bouncing ? 'scale-115' : 'scale-100'
            } ${
              isLiked
                ? 'bg-[#E0654B] text-white border-[#C8533B]'
                : 'bg-[#FAF7F0]/85 text-[#2B2A26] border-[#D8CFC0] hover:border-[#E0654B]'
            }`}
          >
            <Heart
              className={`w-4 h-4 transition-transform ${
                isLiked ? 'fill-current text-white' : 'text-[#E0654B]'
              }`}
            />
            <span>{likesCount}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
