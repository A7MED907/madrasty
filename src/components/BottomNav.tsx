'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calendar, Home, Newspaper } from 'lucide-react';
import { t } from '@/lib/i18n';

export default function BottomNav() {
  const pathname = usePathname();

  // Exactly 3 items: Events (left), Home (center, slightly larger), News (right)
  const items = [
    {
      id: 'events',
      label: t.nav.events,
      icon: Calendar,
      href: '/events',
      isCenter: false,
      isActive: pathname.startsWith('/events'),
    },
    {
      id: 'home',
      label: t.nav.feed,
      icon: Home,
      href: '/',
      isCenter: true,
      isActive: pathname === '/' || pathname === '' || pathname === '/closed',
    },
    {
      id: 'news',
      label: t.nav.news,
      icon: Newspaper,
      href: '/news',
      isCenter: false,
      isActive: pathname.startsWith('/news'),
    },
  ];

  const activeIndex = items.findIndex((i) => i.isActive);

  return (
    <div className="fixed bottom-3 left-0 right-0 z-40 px-4 pb-safe pointer-events-none select-none">
      <nav
        role="navigation"
        aria-label="التنقل الرئيسي"
        dir="ltr"
        className="relative mx-auto flex h-16 max-w-sm items-center justify-between rounded-full border border-[#2B2A26]/10 bg-white/95 p-1.5 floating-nav-shadow backdrop-blur-md pointer-events-auto"
      >
        {/* Sliding active indicator */}
        {activeIndex !== -1 && (
          <span
            className="absolute top-1.5 bottom-1.5 left-1.5 rounded-full bg-[#5B6B3A] shadow-sm transition-transform duration-300 ease-out z-0 pointer-events-none"
            style={{
              width: 'calc((100% - 12px) / 3)',
              transform: `translateX(calc(${activeIndex} * 100%))`,
            }}
            aria-hidden="true"
          />
        )}

        {items.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`relative z-10 flex flex-1 flex-col items-center justify-center py-1 min-h-[44px] rounded-full transition-colors duration-200 active:scale-95 ${
                active ? 'text-white' : 'text-[#6E6B63] hover:text-[#2B2A26]'
              }`}
            >
              <Icon
                className={`${item.isCenter ? 'h-6 w-6' : 'h-5 w-5'} ${
                  active ? 'stroke-[2.5]' : 'stroke-2'
                }`}
              />
              <span
                className={`mt-0.5 text-[11px] leading-tight font-display tracking-wide ${
                  active ? 'font-bold' : 'font-normal'
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
