import React from 'react';
import Link from 'next/link';
import Pushpin from '@/components/Pushpin';
import { brand } from '@/config/brand';
import { ArrowRight, Home, HelpCircle } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center p-4 text-center select-none">
      <div className="relative w-full max-w-md rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-8 sm:p-10 paper-shadow-lifted">
        {/* Pushpin at Top */}
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Pushpin color="coral" />
        </div>

        {/* 404 Badge */}
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E0654B]/15 text-[#E0654B]">
          <span className="font-display text-3xl font-bold">404</span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl text-[#2B2A26] mb-2">
          عفواً، الصفحة غير موجودة
        </h1>

        <p className="text-xs sm:text-sm text-[#6E6B63] leading-relaxed mb-6">
          الرابط الذي تحاول الوصول إليه غير صحيح أو تم نقله.
        </p>

        <div className="space-y-3">
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#5B6B3A] py-3 text-sm font-display text-white shadow-md hover:bg-[#47542C] transition active:scale-98"
          >
            <Home className="h-4 w-4" />
            <span>العودة إلى الرئيسية</span>
          </Link>

          <Link
            href="/admin"
            className="w-full inline-block py-2 text-xs font-bold text-[#6E6B63] hover:text-[#5B6B3A] transition"
          >
            دخول لوحة تحكم الإدارة المدرسية ←
          </Link>
        </div>
      </div>
    </div>
  );
}
