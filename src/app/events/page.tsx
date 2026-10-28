'use client';

import React, { useEffect, useState } from 'react';
import { SchoolEvent } from '@/types/database';
import { ThumbtackSvg } from '@/components/ThumbtackSvg';
import { Calendar, CheckSquare } from 'lucide-react';

const defaultEventBanners = [
  '/demo/event-sports.svg',
  '/demo/event-science.svg',
  '/demo/event-art.svg',
];

export default function EventsPage() {
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/events')
      .then((res) => res.json())
      .then((data) => {
        if (data.events) setEvents(data.events);
      })
      .catch((err) => console.error('Error fetching events:', err))
      .finally(() => setLoading(false));
  }, []);

  const formatEventDate = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleDateString('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  };

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-6 pb-12">
      <h1 className="font-display text-3xl sm:text-4xl text-[#2B2A26] mb-6">
        الفعاليات المدرسية
      </h1>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="rounded-3xl bg-[#FAF7F0] border border-[#D8CFC0] overflow-hidden p-6 animate-pulse space-y-4"
            >
              <div className="h-44 w-full rounded-2xl bg-[#E5DEC9]" />
              <div className="h-4 w-32 rounded bg-[#E5DEC9]" />
              <div className="h-6 w-3/4 rounded bg-[#E5DEC9]" />
              <div className="h-4 w-full rounded bg-[#E5DEC9]" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="my-12 max-w-md mx-auto rounded-3xl bg-[#FAF7F0] border border-[#D8CFC0] p-8 text-center shadow-xs">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center">
            <ThumbtackSvg color="#5B6B3A" className="w-12 h-12" />
          </div>
          <h2 className="font-display text-2xl text-[#2B2A26] mb-2">
            لا توجد فعاليات حالياً
          </h2>
          <p className="text-sm sm:text-base text-[#6E6A61]">
            ترقبوا الإعلان عن الأنشطة والمسابقات المدرسية القادمة قريباً!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {events.map((ev, index) => {
            const defaultBanner = defaultEventBanners[index % defaultEventBanners.length];
            const bannerSrc = ev.image_url || defaultBanner;

            return (
              <article
                key={ev.id}
                className="relative rounded-3xl bg-[#FAF7F0] border border-[#D8CFC0] overflow-hidden shadow-xs flex flex-col"
              >
                <div className="relative h-48 w-full bg-[#E4EFE3] border-b border-[#D8CFC0] overflow-hidden">
                  <img
                    src={bannerSrc}
                    alt={ev.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.src.endsWith('/demo/event-science.svg')) {
                        target.src = '/demo/event-science.svg';
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#5B6B3A] mb-2">
                      <Calendar className="w-4 h-4 shrink-0" />
                      <span>{formatEventDate(ev.starts_at)}</span>
                    </div>

                    <h2 className="font-display text-2xl text-[#2B2A26] mb-3">
                      {ev.title}
                    </h2>

                    <p className="text-base text-[#2B2A26] leading-relaxed mb-5">
                      {ev.description}
                    </p>
                  </div>

                  {ev.requirements && (
                    <div className="rounded-2xl bg-[#FCF5DC] border border-[#DFD7C8] p-4">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#2B2A26] mb-1">
                        <CheckSquare className="w-4 h-4 text-[#5B6B3A]" />
                        <span>ماذا تحتاج للمشاركة؟</span>
                      </div>
                      <p className="text-sm text-[#4A4740] leading-relaxed">
                        {ev.requirements}
                      </p>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
