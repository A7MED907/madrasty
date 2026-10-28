'use client';

import React, { useEffect, useState } from 'react';
import { SchoolNews } from '@/types/database';
import { ThumbtackSvg } from '@/components/ThumbtackSvg';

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

  const formatNewsDate = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleDateString('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-4 pt-6 pb-12">
      <h1 className="font-display text-3xl sm:text-4xl text-[#2B2A26] mb-6">
        الأخبار والبيانات الرسمية
      </h1>

      {loading ? (
        <div className="space-y-6">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="rounded-3xl bg-[#FAF7F0] border border-[#D8CFC0] p-6 sm:p-8 animate-pulse space-y-3"
            >
              <div className="h-4 w-32 rounded bg-[#E5DEC9]" />
              <div className="h-6 w-3/4 rounded bg-[#E5DEC9]" />
              <div className="h-4 w-full rounded bg-[#E5DEC9]" />
              <div className="h-4 w-5/6 rounded bg-[#E5DEC9]" />
            </div>
          ))}
        </div>
      ) : newsList.length === 0 ? (
        <div className="my-12 max-w-md mx-auto rounded-3xl bg-[#FAF7F0] border border-[#D8CFC0] p-8 text-center shadow-xs">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center">
            <ThumbtackSvg color="#5B6B3A" className="w-12 h-12" />
          </div>
          <h2 className="font-display text-2xl text-[#2B2A26] mb-2">
            لا توجد بيانات جديدة
          </h2>
          <p className="text-sm sm:text-base text-[#6E6A61]">
            سيتم نشر آخر القرارات والبيانات المدرسية الرسمية هنا فور صدورها.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {newsList.map((item) => {
            const imageUrl = (item as any).image_url;
            return (
              <article
                key={item.id}
                className="relative rounded-3xl bg-[#FAF7F0] border border-[#D8CFC0] p-6 sm:p-8 pt-8 shadow-xs"
              >
                <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2">
                  <ThumbtackSvg color="#5B6B3A" className="w-7 h-7" />
                </div>

                {imageUrl && (
                  <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-[#E4EFE3] border border-[#D8CFC0] mb-5">
                    <img
                      src={imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/demo/placeholder.svg';
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="text-xs sm:text-sm font-semibold text-[#5B6B3A] mb-2">
                  {formatNewsDate(item.created_at)}
                </div>

                <h2 className="font-display text-2xl sm:text-3xl text-[#2B2A26] mb-3">
                  {item.title}
                </h2>

                <p className="text-base sm:text-lg text-[#2B2A26] leading-relaxed whitespace-pre-wrap">
                  {item.body}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
