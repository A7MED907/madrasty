'use client';

import React, { useEffect, useState } from 'react';
import { SchoolEvent } from '@/types/database';
import { t } from '@/lib/i18n';
import Pushpin from '@/components/Pushpin';
import { Calendar, Clock, AlertCircle } from 'lucide-react';
import Image from 'next/image';

// Tasteful local school event banners (olive/cream palette, zero remote dependencies)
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

  const getEventStatus = (dateString: string) => {
    const diff = new Date(dateString).getTime() - Date.now();
    if (diff < -86400000) return { label: t.events.statusEnded, color: 'text-[#6E6B63] bg-[#2B2A26]/8 border-[#2B2A26]/10' };
    if (diff <= 86400000 && diff >= 0)
      return { label: t.events.statusHappening, color: 'text-[#5B6B3A] bg-[#EFF6EC] border-[#D1E5CC]' };
    return { label: t.events.statusUpcoming, color: 'text-[#8C5A0A] bg-[#FFF8DB] border-[#F3E5A5]' };
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 pb-1 border-b border-[#2B2A26]/8">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#5B6B3A]/15 text-[#5B6B3A]">
          <Calendar className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-display text-2xl text-[#2B2A26] leading-snug">
            {t.events.pageTitle}
          </h1>
          <p className="text-xs text-[#6E6B63]">
            {t.events.pageSubtitle}
          </p>
        </div>
      </div>

      {/* Events Cards */}
      <div className="space-y-6 pt-1">
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="relative animate-pulse rounded-2xl border border-[#2B2A26]/8 bg-white/70 p-5 space-y-3 paper-shadow"
            >
              <div className="h-36 w-full rounded-xl bg-[#2B2A26]/10" />
              <div className="h-5 w-3/4 rounded bg-[#2B2A26]/10" />
              <div className="h-3 w-full rounded bg-[#2B2A26]/8" />
              <div className="h-3 w-2/3 rounded bg-[#2B2A26]/8" />
            </div>
          ))
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#2B2A26]/15 bg-white/40 px-6 py-12 text-center paper-shadow">
            <Calendar className="h-10 w-10 text-[#6E6B63] mb-3 opacity-60" />
            <h3 className="font-display text-lg text-[#2B2A26]">
              {t.events.emptyTitle}
            </h3>
            <p className="mt-1 text-xs text-[#6E6B63]">
              {t.events.emptySubtitle}
            </p>
          </div>
        ) : (
          events.map((event, index) => {
            const status = getEventStatus(event.starts_at);
            const banner = event.image_url || defaultEventBanners[index % defaultEventBanners.length];

            return (
              <article
                key={event.id}
                className="relative overflow-hidden rounded-3xl border border-[#2B2A26]/10 bg-white/80 p-5 paper-shadow transition hover:paper-shadow-lifted"
              >
                {/* Pushpin at top center */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
                  <Pushpin color={index % 2 === 0 ? 'coral' : 'olive'} />
                </div>

                {/* Banner Image with Next/Image and lazy loading */}
                <div className="relative h-40 w-full overflow-hidden rounded-2xl bg-[#EBDDC7]/60 mb-4">
                  <Image
                    src={banner}
                    alt={event.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 540px"
                    loading="lazy"
                    className="object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/demo/placeholder.svg';
                    }}
                  />
                  <div className="absolute top-3 right-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold font-display shadow-sm ${status.color}`}
                    >
                      {status.label}
                    </span>
                  </div>
                </div>

                {/* Event Title */}
                <h2 className="font-display text-xl text-[#2B2A26] leading-tight">
                  {event.title}
                </h2>

                {/* Event Description (Large readable font) */}
                <p className="mt-2 text-[15px] sm:text-[16px] leading-[1.7] text-[#2B2A26]/90">
                  {event.description}
                </p>

                {/* Date & Time Badge */}
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#F6F1E7] px-3.5 py-2 text-xs font-semibold text-[#2B2A26]">
                  <Clock className="h-4 w-4 text-[#5B6B3A]" />
                  <span className="text-[#6E6B63] font-normal">{t.events.dateLabel}</span>
                  <span className="font-bold text-[#2B2A26]">
                    {formatEventDate(event.starts_at)}
                  </span>
                </div>

                {/* Requirements / What you need to join */}
                {event.requirements && (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#D49228]/30 bg-[#FFF8DB] p-3 text-xs text-[#8C5A0A]">
                    <AlertCircle className="h-4 w-4 text-[#D49228] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold font-display ml-1 text-sm text-[#8C5A0A]">
                        {t.events.requirementsLabel}
                      </span>
                      <span className="leading-relaxed">{event.requirements}</span>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
