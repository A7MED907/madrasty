'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calendar, Home, Newspaper } from 'lucide-react';

export default function BottomNav() {
  const pathname = usePathname();

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  let activeIndex = 1;
  if (pathname?.startsWith('/events')) {
    activeIndex = 0;
  } else if (pathname?.startsWith('/news')) {
    activeIndex = 2;
  } else {
    activeIndex = 1;
  }

  const items = [
    {
      href: '/events',
      label: 'الفعاليات',
      icon: Calendar,
      isCenter: false,
      active: activeIndex === 0,
    },
    {
      href: '/',
      label: 'الرئيسية',
      icon: Home,
      isCenter: true,
      active: activeIndex === 1,
    },
    {
      href: '/news',
      label: 'الأخبار',
      icon: Newspaper,
      isCenter: false,
      active: activeIndex === 2,
    },
  ];

  return (
    <nav
      aria-label="التنقل الرئيسي"
      dir="ltr"
      className="fixed bottom-4 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none pb-[env(safe-area-inset-bottom)]"
    >
      <div className="pointer-events-auto relative grid grid-cols-3 items-center w-full max-w-[330px] h-16 p-1.5 rounded-full bg-[#FAF7F0]/95 backdrop-blur-md border border-[#D8CFC0] shadow-lg">
        {/* Smooth sliding active indicator */}
        <span
          aria-hidden="true"
          style={{
            transform: `translateX(${activeIndex * 100}%)`,
          }}
          className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc((100%-0.75rem)/3)] rounded-full bg-[#5B6B3A] transition-transform duration-200 ease-out"
        />

        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              dir="rtl"
              aria-current={item.active ? 'page' : undefined}
              className={`relative z-10 min-h-[48px] flex flex-col items-center justify-center rounded-full transition-colors duration-150 whitespace-nowrap shrink-0 ${
                item.active
                  ? 'text-white'
                  : 'text-[#2B2A26] hover:text-[#5B6B3A]'
              }`}
            >
              <Icon
                className={
                  item.isCenter
                    ? 'w-6 h-6 stroke-[2.3]'
                    : 'w-5 h-5 stroke-[2]'
                }
              />
              <span className="font-display text-[11px] leading-tight mt-0.5">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
