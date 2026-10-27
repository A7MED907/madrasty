'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Post, PostCategory } from '@/types/database';
import { formatRelativeTimeArabic } from '@/lib/format-time';
import { t } from '@/lib/i18n';
import { useAdmin } from '@/context/AdminContext';
import Pushpin from './Pushpin';
import {
  Heart,
  Clock,
  Tag,
  MoreVertical,
  Check,
  CheckCircle2,
  Trash2,
  Ban,
  Flame,
} from 'lucide-react';

interface PostCardProps {
  post: Post;
  onLikeChange?: (postId: string, liked: boolean, count: number) => void;
  onResolvedToggle?: (postId: string, newResolvedAt: string | null) => void;
  onPostDelete?: (postId: string) => void;
}

/**
 * Computes a stable, deterministic slight rotation angle between -1.5deg and 1.5deg
 */
export function getDeterministicRotation(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  const normalized = (Math.abs(hash) % 301) / 100 - 1.5;
  return Math.round(normalized * 10) / 10;
}

const paperStyles: Record<
  PostCategory,
  {
    bg: string;
    border: string;
    tagBg: string;
    tagText: string;
    pinColor: 'amber' | 'coral' | 'olive';
  }
> = {
  lost: {
    bg: 'bg-[#FFF8DB]',
    border: 'border-[#F3E5A5]',
    tagBg: 'bg-[#FBE89E]/60',
    tagText: 'text-[#84681A]',
    pinColor: 'amber',
  },
  complaint: {
    bg: 'bg-[#FCECE6]',
    border: 'border-[#F7D2C4]',
    tagBg: 'bg-[#F7D2C4]/60',
    tagText: 'text-[#964028]',
    pinColor: 'coral',
  },
  suggestion: {
    bg: 'bg-[#EFF6EC]',
    border: 'border-[#D1E5CC]',
    tagBg: 'bg-[#D1E5CC]/60',
    tagText: 'text-[#446636]',
    pinColor: 'olive',
  },
};

export default function PostCard({
  post,
  onLikeChange,
  onResolvedToggle,
  onPostDelete,
}: PostCardProps) {
  const { isAdmin } = useAdmin();
  const [isLiked, setIsLiked] = useState<boolean>(post.is_liked_by_me || false);
  const [likesCount, setLikesCount] = useState<number>(post.likes_count || 0);
  const [resolvedAt, setResolvedAt] = useState<string | null>(post.resolved_at || null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on click outside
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

  const style = paperStyles[post.category] || paperStyles.suggestion;
  const categoryLabel = t.categories[post.category] || post.category;
  const rotationAngle = getDeterministicRotation(post.id);
  const isResolved = Boolean(resolvedAt);

  const handleToggleLike = async () => {
    const nextLiked = !isLiked;
    const nextCount = nextLiked ? likesCount + 1 : Math.max(0, likesCount - 1);
    setIsLiked(nextLiked);
    setLikesCount(nextCount);
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 450);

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

  // Admin action: Toggle resolved
  const handleToggleResolved = async () => {
    setIsActionLoading(true);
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
    } finally {
      setIsActionLoading(false);
    }
  };

  // Admin action: Delete post
  const handleDeletePost = async () => {
    if (!confirm(t.adminActions.confirmDelete)) return;
    setIsActionLoading(true);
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
    } finally {
      setIsActionLoading(false);
    }
  };

  // Admin action: Block device
  const handleToggleBlockDevice = async () => {
    if (!post.device_id) return;
    if (!confirm(t.adminActions.confirmBlock)) return;
    setIsActionLoading(true);
    setIsMenuOpen(false);
    try {
      await fetch(`/api/admin/devices/${post.device_id}/toggle-block`, {
        method: 'POST',
      });
      alert('تم تحديث حالة الجهاز بنجاح');
    } catch (err) {
      console.error('Failed to toggle device block:', err);
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <article
      style={{
        transform: `rotate(${rotationAngle}deg)`,
      }}
      className={`relative rounded-2xl border ${style.border} ${style.bg} p-5 sm:p-6 paper-shadow transition-transform duration-200 hover:rotate-0 hover:paper-shadow-lifted ${
        isResolved ? 'opacity-90' : ''
      }`}
    >
      {/* Clean Round Thumbtack at top center */}
      <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
        <Pushpin color={style.pinColor} />
      </div>

      {/* Top Header: Author info, Admin-Only Class badge, Category Tag, Admin Menu */}
      <div className="flex items-start justify-between gap-3 pt-1">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-base text-[#2B2A26] tracking-tight">
              {post.author_name}
            </span>

            {/* Security Critical: Class badge shown ONLY when viewer is logged-in admin or owner */}
            {isAdmin && post.class_code && (
              <span className="inline-flex items-center rounded-md bg-[#2B2A26]/8 px-2 py-0.5 text-xs font-bold text-[#5B6B3A] font-mono border border-[#5B6B3A]/20">
                {t.classes.classLabel} {post.class_code}
              </span>
            )}

            {/* Subtle "تم الحل" badge if post is marked resolved */}
            {isResolved && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#5B6B3A]/15 text-[#5B6B3A] px-2.5 py-0.5 text-[11px] font-bold border border-[#5B6B3A]/25">
                <Check className="h-3 w-3 stroke-[2.5]" />
                <span>{t.feed.resolvedBadge}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 mt-0.5 text-xs text-[#6E6B63]">
            <Clock className="h-3.5 w-3.5 opacity-70" />
            <time dateTime={post.created_at}>
              {formatRelativeTimeArabic(post.created_at)}
            </time>
          </div>
        </div>

        {/* Right side: Category badge & Admin Three-Dots Menu */}
        <div className="flex items-center gap-2">
          {/* Category Label badge */}
          <span
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${style.tagBg} ${style.tagText}`}
          >
            <Tag className="h-3 w-3 stroke-[2.5]" />
            <span>{categoryLabel}</span>
          </span>

          {/* Admin Vertical Three-Dots Menu */}
          {isAdmin && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                disabled={isActionLoading}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#6E6B63] hover:bg-[#2B2A26]/10 hover:text-[#2B2A26] transition"
                aria-label="إجراءات الإدارة"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {isMenuOpen && (
                <div className="absolute left-0 top-8 z-30 w-40 rounded-2xl border border-[#2B2A26]/10 bg-white/95 p-1.5 shadow-lg backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 text-right">
                  {/* Mark as done / Undo */}
                  <button
                    type="button"
                    onClick={handleToggleResolved}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#2B2A26] hover:bg-[#F6F1E7] transition"
                  >
                    {isResolved ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-[#5B6B3A]" />
                        <span>{t.adminActions.unmarkResolved}</span>
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 text-[#5B6B3A]" />
                        <span>{t.adminActions.markResolved}</span>
                      </>
                    )}
                  </button>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={handleDeletePost}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#E0654B] hover:bg-[#FCECE6] transition"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>{t.adminActions.deletePost}</span>
                  </button>

                  {/* Block device */}
                  {post.device_id && (
                    <button
                      type="button"
                      onClick={handleToggleBlockDevice}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#8C5A0A] hover:bg-[#FFF8DB] transition"
                    >
                      <Ban className="h-4 w-4" />
                      <span>{t.adminActions.blockDevice}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Post Body: Large, highly legible Arabic text */}
      <p className="mt-4 text-[16px] sm:text-[17px] leading-[1.8] text-[#2B2A26] font-normal break-words whitespace-pre-wrap select-text">
        {post.body}
      </p>

      {/* Bottom Footer: Like Button with Warm Coral Accent & Bounce Animation */}
      <div className="mt-5 flex items-center justify-between border-t border-[#2B2A26]/8 pt-3.5">
        <div className="text-xs text-[#6E6B63] font-medium">
          {!isResolved && post.ranking_score !== undefined && post.likes_count > 3 && (
            <span className="inline-flex items-center gap-1 text-[#5B6B3A] font-semibold">
              <Flame className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>نشط الآن</span>
            </span>
          )}
        </div>

        <button
          onClick={handleToggleLike}
          className={`group flex items-center gap-2.5 rounded-xl px-3.5 py-2 min-h-[44px] transition active:scale-95 ${
            isLiked
              ? 'bg-[#E0654B]/15 text-[#E0654B] ring-1 ring-[#E0654B]/30'
              : 'bg-[#2B2A26]/5 text-[#6E6B63] hover:bg-[#2B2A26]/10 hover:text-[#2B2A26]'
          }`}
          aria-label={isLiked ? t.feed.liked : t.feed.like}
        >
          <Heart
            className={`h-5 w-5 transition-transform duration-200 ${
              isLiked
                ? `fill-[#E0654B] text-[#E0654B] ${isAnimating ? 'animate-heart-bounce' : ''}`
                : 'text-[#6E6B63] group-hover:scale-110'
            }`}
          />
          <span className="font-mono text-sm font-bold text-[#2B2A26]">
            {likesCount}
          </span>
        </button>
      </div>
    </article>
  );
}
