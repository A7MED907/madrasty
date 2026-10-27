'use client';

import React, { useEffect, useState } from 'react';
import { SchoolNews } from '@/types/database';
import { Megaphone, ChevronLeft, X } from 'lucide-react';
import Link from 'next/link';

export default function NewsStrip() {
  const [latestNews, setLatestNews] = useState<SchoolNews | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    fetch('/api/news')
      .then((res) => res.json())
      .then((data) => {
        if (data.news && data.news.length > 0) {
          setLatestNews(data.news[0]);
        }
      })
      .catch((err) => console.error('Failed to fetch latest news:', err));
  }, []);

  if (!latestNews || isDismissed) return null;

  return (
    <>
      {/* Taped Bulletin Banner Strip */}
      <div className="relative mx-auto w-full pt-1 pb-2">
        <div className="relative overflow-hidden rounded-xl border border-[#D49228]/40 bg-[#FFF9E6] px-3.5 py-2.5 shadow-sm">
          {/* Subtle tape piece effect on top */}
          <div className="absolute -top-1.5 left-8 w-10 h-3 bg-amber-100/80 border border-amber-200/60 rotate-2 opacity-80" />

          <div className="flex items-center justify-between gap-2.5">
            <button
              onClick={() => setIsOpen(true)}
              className="flex items-center gap-2.5 flex-1 text-right text-xs font-semibold text-[#2B2A26] hover:text-[#5B6B3A] transition"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#D49228]/15 text-[#8C5A0A]">
                <Megaphone className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="inline-block rounded bg-[#8C5A0A]/10 px-1.5 py-0.2 text-[10px] font-bold text-[#8C5A0A] ml-1.5 font-display">
                  تنبيه رسمي
                </span>
                <span className="truncate inline-block max-w-[200px] sm:max-w-xs align-bottom">
                  {latestNews.title}
                </span>
              </div>
              <ChevronLeft className="h-4 w-4 shrink-0 text-[#6E6B63]" />
            </button>

            <button
              onClick={() => setIsDismissed(true)}
              className="p-1 text-[#6E6B63] hover:text-[#2B2A26] rounded-md transition"
              aria-label="إغلاق التنبيه"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* News Details Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#2B2A26]/10 bg-[#FFFDF9] p-6 text-[#2B2A26] paper-shadow-lifted">
            <div className="flex items-start justify-between pb-3 border-b border-[#2B2A26]/8">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5B6B3A]/15 text-[#5B6B3A]">
                  <Megaphone className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-[#5B6B3A] font-display">
                    بيان إدارة المدرسة
                  </span>
                  <h3 className="font-bold text-base text-[#2B2A26]">
                    {latestNews.title}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-xl p-1.5 text-[#6E6B63] hover:bg-[#2B2A26]/5 hover:text-[#2B2A26] transition"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#2B2A26]/90 whitespace-pre-line">
              {latestNews.body}
            </p>

            <div className="mt-6 flex items-center justify-between pt-3 border-t border-[#2B2A26]/8">
              <span className="text-xs text-[#6E6B63]">
                منشور بلوحة الإعلانات الرسمية
              </span>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-xl bg-[#5B6B3A] px-4 py-2 text-xs font-bold text-white hover:bg-[#47542C] transition active:scale-95"
              >
                حسناً، فهمت
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
