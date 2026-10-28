'use client';

import React, { useEffect, useState } from 'react';
import { SchoolNews } from '@/types/database';
import { formatRelativeTimeArabic } from '@/lib/format-time';
import { t } from '@/lib/i18n';
import Pushpin from '@/components/Pushpin';
import { Newspaper, Clock, Megaphone } from 'lucide-react';
import Image from 'next/image';

const defaultNewsBanners = [
  '/demo/news-exams.svg',
  '/demo/news-uniform.svg',
  '/demo/news-library.svg',
];

export default function NewsPage() {
  const [newsList, setNewsList] = useState<SchoolNews[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/news')
      .then((res) => res.json())
      .then((data) => {
        if (data.news) setNewsList(data.news);
      })
      .catch((err) => console.error('Error fetching news:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 pb-1 border-b border-[#2B2A26]/8">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#5B6B3A]/15 text-[#5B6B3A]">
          <Newspaper className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-display text-2xl text-[#2B2A26] leading-snug">
            {t.news.pageTitle}
          </h1>
          <p className="text-xs text-[#6E6B63]">
            {t.news.pageSubtitle}
          </p>
        </div>
      </div>

      {/* News List */}
      <div className="space-y-6 pt-1">
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="relative animate-pulse rounded-2xl border border-[#2B2A26]/8 bg-white/70 p-6 space-y-3 paper-shadow"
            >
              <div className="h-4 w-1/3 rounded bg-[#2B2A26]/10" />
              <div className="h-5 w-3/4 rounded bg-[#2B2A26]/10" />
              <div className="h-3.5 w-full rounded bg-[#2B2A26]/8" />
              <div className="h-3.5 w-4/5 rounded bg-[#2B2A26]/8" />
            </div>
          ))
        ) : newsList.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#2B2A26]/15 bg-white/40 px-6 py-12 text-center paper-shadow">
            <Megaphone className="h-10 w-10 text-[#6E6B63] mb-3 opacity-60" />
            <h3 className="font-display text-lg text-[#2B2A26]">
              {t.news.emptyTitle}
            </h3>
            <p className="mt-1 text-xs text-[#6E6B63]">
              {t.news.emptySubtitle}
            </p>
          </div>
        ) : (
          newsList.map((item, index) => {
            const banner = (item as any).image_url || defaultNewsBanners[index % defaultNewsBanners.length];
            return (
              <article
                key={item.id}
                className="relative rounded-2xl border border-[#2B2A26]/10 bg-white/80 p-6 paper-shadow transition hover:paper-shadow-lifted overflow-hidden"
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
                  <Pushpin color={index % 2 === 0 ? 'olive' : 'amber'} />
                </div>

                {banner && (
                  <div className="relative h-36 w-full overflow-hidden rounded-xl bg-[#EBDDC7]/60 mb-4">
                    <Image
                      src={banner}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 540px"
                      loading="lazy"
                      className="object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/demo/placeholder.svg';
                      }}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#5B6B3A]/10 px-3 py-1 text-xs font-bold text-[#5B6B3A] font-display">
                    إعلان رسمي
                  </span>
                  <div className="flex items-center gap-1 text-xs text-[#6E6B63]">
                    <Clock className="h-3.5 w-3.5" />
                    <time dateTime={item.created_at}>
                      {formatRelativeTimeArabic(item.created_at)}
                    </time>
                  </div>
                </div>

              <h2 className="mt-3 font-display text-xl text-[#2B2A26]">
                {item.title}
              </h2>

              <p className="mt-2 text-[15px] sm:text-[16px] leading-[1.8] text-[#2B2A26]/90 whitespace-pre-line">
                {item.body}
              </p>
            </article>
          );
        })
      )}
      </div>
    </div>
  );
}
