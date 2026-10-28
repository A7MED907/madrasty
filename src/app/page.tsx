'use client';

import React, { Suspense, useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Post, PostCategory } from '@/types/database';
import CategoryFilter from '@/components/CategoryFilter';
import PostCard from '@/components/PostCard';
import { t } from '@/lib/i18n';
import Link from 'next/link';
import {
  RotateCcw,
  Sparkles,
  PenSquare,
  Newspaper,
  ArrowLeft,
} from 'lucide-react';

function EmptyBoardIllustration() {
  return (
    <svg
      width="110"
      height="100"
      viewBox="0 0 110 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto mb-3"
      aria-hidden="true"
    >
      <rect x="5" y="8" width="100" height="84" rx="10" fill="#EBDDC7" stroke="#D3C3A8" strokeWidth="2" />
      <circle cx="25" cy="30" r="1.5" fill="#C2B193" />
      <circle cx="85" cy="40" r="1.5" fill="#C2B193" />
      <circle cx="50" cy="75" r="1.5" fill="#C2B193" />
      <circle cx="35" cy="65" r="1.2" fill="#C2B193" />
      <rect
        x="20"
        y="22"
        width="42"
        height="48"
        rx="4"
        fill="#FFF8DB"
        stroke="#F3E5A5"
        strokeWidth="1.5"
        transform="rotate(-4 20 22)"
      />
      <line x1="26" y1="36" x2="52" y2="34" stroke="#D9CCA0" strokeWidth="2" strokeLinecap="round" />
      <line x1="27" y1="44" x2="48" y2="42" stroke="#D9CCA0" strokeWidth="2" strokeLinecap="round" />
      <line x1="28" y1="52" x2="42" y2="51" stroke="#D9CCA0" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="40" cy="20" rx="3.5" ry="1.5" fill="#8C2918" />
      <circle cx="40" cy="17" r="4" fill="#D94E34" />
      <circle cx="38.5" cy="15.5" r="1" fill="white" fillOpacity="0.75" />
      <rect
        x="60"
        y="38"
        width="34"
        height="38"
        rx="4"
        fill="#FCECE6"
        stroke="#F7D2C4"
        strokeWidth="1.5"
        transform="rotate(6 60 38)"
      />
      <ellipse cx="78" cy="38" rx="3" ry="1.2" fill="#34401E" />
      <circle cx="78" cy="35" r="3.5" fill="#5B6B3A" />
      <circle cx="76.8" cy="33.8" r="0.9" fill="white" fillOpacity="0.75" />
    </svg>
  );
}

function FeedContent() {
  const searchParams = useSearchParams();

  const urlCategory = (searchParams.get('cat') as PostCategory | 'all') || 'all';
  const [selectedCategory, setSelectedCategory] = useState<PostCategory | 'all'>(urlCategory);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Sync state if URL changes externally (e.g. browser back/forward)
  useEffect(() => {
    if (urlCategory && urlCategory !== selectedCategory) {
      setSelectedCategory(urlCategory);
    }
  }, [urlCategory]);

  const fetchPosts = useCallback(async (cat: PostCategory | 'all') => {
    setLoading(true);
    try {
      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('madrasty_device_token') : null;
      const url = cat === 'all' ? '/api/posts' : `/api/posts?category=${cat}`;
      const res = await fetch(url, {
        cache: 'no-store',
        headers: {
          ...(storedToken ? { 'x-device-token': storedToken } : {}),
        },
      });

      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      } else {
        console.error('Failed to load posts from API, status:', res.status);
      }
    } catch (err) {
      console.error('Failed to load posts:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts(selectedCategory);
  }, [selectedCategory, fetchPosts]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchPosts(selectedCategory);
  };

  const handleCategorySelect = (category: PostCategory | 'all') => {
    if (category === selectedCategory && !loading) return;

    setSelectedCategory(category);

    // Update browser URL silently without triggering a disruptive Next.js router cycle
    if (typeof window !== 'undefined') {
      const newUrl = category === 'all' ? '/' : `/?cat=${category}`;
      window.history.replaceState(null, '', newUrl);
    }
  };

  const handlePostResolvedToggle = (postId: string, newResolvedAt: string | null) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, resolved_at: newResolvedAt } : p))
    );
  };

  const handlePostDelete = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const postRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // FLIP smooth re-ranking animation when a post is boosted
  const handlePostBoost = (postId: string, newCount: number) => {
    // 1. First: Record current bounding box positions
    const prevTops = new Map<string, number>();
    postRefs.current.forEach((el, id) => {
      if (el) {
        prevTops.set(id, el.getBoundingClientRect().top);
      }
    });

    // Re-rank posts in state
    setPosts((prev) => {
      const updated = prev.map((p) => {
        if (p.id === postId) {
          const hoursSince = Math.max(0, (Date.now() - new Date(p.created_at).getTime()) / (1000 * 60 * 60));
          const score = p.resolved_at ? 0 : newCount / Math.pow(hoursSince + 2.0, 1.2);
          return { ...p, likes_count: newCount, ranking_score: score };
        }
        return p;
      });

      return [...updated].sort((a, b) => {
        const aResolved = a.resolved_at ? 1 : 0;
        const bResolved = b.resolved_at ? 1 : 0;
        if (aResolved !== bResolved) return aResolved - bResolved;
        return (b.ranking_score || 0) - (a.ranking_score || 0);
      });
    });

    // 2. Invert & Play: Animate using hardware-accelerated transform only
    requestAnimationFrame(() => {
      postRefs.current.forEach((el, id) => {
        if (!el) return;
        const oldTop = prevTops.get(id);
        if (oldTop === undefined) return;
        const newTop = el.getBoundingClientRect().top;
        const deltaY = oldTop - newTop;

        if (deltaY !== 0) {
          el.style.transform = `translateY(${deltaY}px)`;
          el.style.transition = 'none';

          requestAnimationFrame(() => {
            el.style.transition = 'transform 650ms cubic-bezier(0.16, 1, 0.3, 1)';
            el.style.transform = 'translateY(0px)';

            const handleTransitionEnd = () => {
              el.style.transform = '';
              el.style.transition = '';
              el.removeEventListener('transitionend', handleTransitionEnd);
            };
            el.addEventListener('transitionend', handleTransitionEnd);
          });
        }
      });
    });
  };

  return (
    <div className="space-y-4">
      {/* Subtle compact top bar: Small link to News + Tiny refresh icon (no clutter) */}
      <div className="flex items-center justify-between px-1 text-xs text-[#6E6B63]">
        <Link
          href="/news"
          className="group inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 border border-[#2B2A26]/8 hover:bg-white hover:text-[#5B6B3A] transition shadow-xs"
        >
          <Newspaper className="h-3.5 w-3.5 text-[#5B6B3A]" />
          <span className="font-medium">آخر أخبار الإدارة</span>
          <ArrowLeft className="h-3 w-3 transition group-hover:-translate-x-0.5" />
        </Link>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70 border border-[#2B2A26]/8 text-[#6E6B63] hover:text-[#2B2A26] hover:bg-white transition active:scale-95 shadow-xs"
          title="تحديث اللوحة"
          aria-label="تحديث اللوحة"
        >
          <RotateCcw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#5B6B3A]' : ''}`} />
        </button>
      </div>

      {/* Header bar: Title */}
      <div className="flex items-center gap-2 pt-1 px-1">
        <Sparkles className="h-4 w-4 text-[#5B6B3A]" />
        <h2 className="font-display text-xl text-[#2B2A26] tracking-wide">
          {t.feed.trendingTitle}
        </h2>
      </div>

      {/* Category Filter: single filter row inside the page only */}
      <CategoryFilter
        selectedCategory={selectedCategory}
        onSelect={handleCategorySelect}
      />

      {/* Posts Feed: Paper Cards pinned to the board */}
      <div className="space-y-6 pt-2 pb-6">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="relative animate-pulse rounded-2xl border border-[#2B2A26]/8 bg-white/60 p-6 space-y-4 paper-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-4 w-28 rounded bg-[#2B2A26]/10" />
                  <div className="h-3 w-16 rounded bg-[#2B2A26]/8" />
                </div>
                <div className="h-6 w-20 rounded-full bg-[#2B2A26]/10" />
              </div>
              <div className="space-y-2 pt-2">
                <div className="h-3.5 w-full rounded bg-[#2B2A26]/10" />
                <div className="h-3.5 w-4/5 rounded bg-[#2B2A26]/10" />
              </div>
              <div className="flex justify-end pt-2">
                <div className="h-8 w-20 rounded-xl bg-[#2B2A26]/8" />
              </div>
            </div>
          ))
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#2B2A26]/15 bg-white/40 px-6 py-12 text-center paper-shadow">
            <EmptyBoardIllustration />
            <h3 className="font-display text-lg text-[#2B2A26]">
              {t.feed.emptyTitle}
            </h3>
            <p className="mt-1 text-xs text-[#6E6B63] max-w-xs leading-relaxed">
              {t.feed.emptySubtitle}
            </p>
            <Link
              href="/new"
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#5B6B3A] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#47542C] active:scale-95 transition"
            >
              <PenSquare className="h-4 w-4" />
              <span className="font-display text-sm">{t.feed.createFirstPost}</span>
            </Link>
          </div>
        ) : (
          posts.map((post) => (
            <div
              key={post.id}
              ref={(el) => {
                if (el) {
                  postRefs.current.set(post.id, el);
                } else {
                  postRefs.current.delete(post.id);
                }
              }}
              className="will-change-transform"
            >
              <PostCard
                post={post}
                onLikeChange={(postId, liked, count) => {
                  setPosts((prev) =>
                    prev.map((p) =>
                      p.id === postId ? { ...p, is_liked_by_me: liked, likes_count: count } : p
                    )
                  );
                }}
                onBoost={handlePostBoost}
                onResolvedToggle={handlePostResolvedToggle}
                onPostDelete={handlePostDelete}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function FeedPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-[#6E6B63] font-display text-base">
          جارٍ إعداد لوحة المدرسة...
        </div>
      }
    >
      <FeedContent />
    </Suspense>
  );
}
