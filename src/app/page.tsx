'use client';

import React, { Suspense, useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Post, PostCategory } from '@/types/database';
import PostCard from '@/components/PostCard';
import { ThumbtackSvg } from '@/components/ThumbtackSvg';
import { RotateCw, ArrowLeft, CheckCircle2 } from 'lucide-react';

const filterButtons: { key: PostCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'lost', label: 'مفقودات' },
  { key: 'complaint', label: 'شكاوى' },
  { key: 'suggestion', label: 'اقتراحات' },
];

function FeedContent() {
  const searchParams = useSearchParams();

  const urlCategory = (searchParams.get('cat') as PostCategory | 'all') || 'all';
  const [selectedCategory, setSelectedCategory] = useState<PostCategory | 'all'>(urlCategory);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showPrivacyNotice, setShowPrivacyNotice] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const dismissed = localStorage.getItem('madrasty_privacy_notice_dismissed');
      if (!dismissed) {
        setShowPrivacyNotice(true);
      }
    }
  }, []);

  const dismissPrivacyNotice = () => {
    setShowPrivacyNotice(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('madrasty_privacy_notice_dismissed', 'true');
    }
  };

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
            el.style.transition = 'transform 450ms cubic-bezier(0.2, 0, 0, 1)';
            el.style.transform = '';
          });
        }
      });
    });
  };

  const activePosts = posts.filter((p) => !p.resolved_at);
  const resolvedPosts = posts.filter((p) => Boolean(p.resolved_at));

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-5 pb-6">
      {/* Transparency Notice Banner */}
      {showPrivacyNotice && (
        <div
          role="status"
          className="mb-5 rounded-2xl bg-[#FAF7F0] border border-[#D8CFC0] px-4 py-3 flex items-center justify-between gap-3 shadow-xs"
        >
          <p className="text-sm sm:text-base text-[#2B2A26] font-medium">
            بنسجل اسم جهازك فقط و فصلك لحمايه الجميع
          </p>
          <button
            type="button"
            onClick={dismissPrivacyNotice}
            className="min-h-[44px] px-4 py-1.5 rounded-xl bg-[#5B6B3A] text-white text-xs sm:text-sm font-semibold hover:bg-[#4A582E] transition-colors whitespace-nowrap shrink-0"
          >
            فهمت
          </button>
        </div>
      )}

      {/* Filter Row + Refresh Button + Quiet News Link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-7">
        <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
          <div
            role="tablist"
            aria-label="تصفية المنشورات حسب الفئة"
            className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 rounded-2xl bg-[#EAE3D2] border border-[#D8CFC0] flex-1 sm:flex-initial"
          >
            {filterButtons.map((tab) => {
              const active = selectedCategory === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCategorySelect(tab.key)}
                  className={`min-h-[44px] px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 text-center ${
                    active
                      ? 'bg-[#5B6B3A] text-white shadow-xs'
                      : 'text-[#2B2A26] hover:bg-[#FAF7F0]/60'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Icon-only refresh button */}
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="تحديث اللوحة"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D8CFC0] bg-[#FAF7F0] text-[#2B2A26] hover:bg-[#EFE9DA] transition-colors shrink-0"
          >
            <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Quiet link to News page */}
        <Link
          href="/news"
          className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#5B6B3A] hover:text-[#4A582E] transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <span>تابع آخر أخبار المدرسة</span>
          <ArrowLeft className="w-4 h-4" />
        </Link>
      </div>

      {/* Feed Area */}
      {loading ? (
        <div aria-label="جاري تحميل اللوحة..." className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-52 rounded-2xl bg-[#FAF7F0] border border-[#D8CFC0] p-5 animate-pulse flex flex-col justify-between"
            >
              <div className="h-4 w-24 rounded bg-[#E5DEC9]" />
              <div className="space-y-2.5">
                <div className="h-4 w-full rounded bg-[#E5DEC9]" />
                <div className="h-4 w-4/5 rounded bg-[#E5DEC9]" />
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-[#E5DEC9]">
                <div className="h-4 w-20 rounded bg-[#E5DEC9]" />
                <div className="h-9 w-16 rounded-xl bg-[#E5DEC9]" />
              </div>
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="my-12 max-w-md mx-auto rounded-3xl bg-[#FAF7F0] border border-[#D8CFC0] p-8 text-center shadow-xs">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center">
            <ThumbtackSvg color="#5B6B3A" className="w-12 h-12" />
          </div>
          <h2 className="font-display text-2xl text-[#2B2A26] mb-2">
            اللوحة فارغة حالياً
          </h2>
          <p className="text-sm sm:text-base text-[#6E6A61] mb-6">
            كن أول من يعلق ورقة جديدة في هذا القسم!
          </p>
          <Link
            href="/new"
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#5B6B3A] text-white font-semibold text-sm inline-flex items-center justify-center hover:bg-[#4A582E] transition-colors"
          >
            أضف ورقة
          </Link>
        </div>
      ) : (
        <>
          {/* Active Posts Grid */}
          <section aria-label="المنشورات النشطة" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
            {activePosts.map((post) => (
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
            ))}
          </section>

          {/* Resolved Posts Section */}
          {resolvedPosts.length > 0 && (
            <section aria-label="الموضوعات المحلولة" className="mt-12 pt-8 border-t border-[#DFD7C8]">
              <div className="flex items-center gap-2 mb-6 text-[#5B6B3A]">
                <CheckCircle2 className="w-5 h-5" />
                <h2 className="font-display text-xl sm:text-2xl text-[#2B2A26]">
                  الموضوعات المحلولة
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {resolvedPosts.map((post) => (
                  <div key={post.id}>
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
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}

export default function FeedPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-[#6E6A61] font-display text-base">
          جارٍ إعداد لوحة المدرسة...
        </div>
      }
    >
      <FeedContent />
    </Suspense>
  );
}
