'use client';

import React from 'react';
import Link from 'next/link';
import { brand } from '@/config/brand';
import { useAdmin } from '@/context/AdminContext';
import PWAInstallButton from '@/components/PWAInstallButton';
import { Shield, Plus } from 'lucide-react';

export default function Header() {
  const { isAdmin } = useAdmin();

  return (
    <header className="sticky top-0 z-30 border-b border-[#DFD7C8] bg-[#F6F1E7]/95 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark Only */}
        <Link
          href="/"
          className="font-display text-2xl sm:text-3xl text-[#2B2A26] tracking-normal hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
        >
          {brand.schoolName}
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton />

          {isAdmin && (
            <Link
              href="/admin"
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#5B6B3A]/30 bg-[#E4EFE3] text-[#2B2A26] hover:bg-[#D5E6D3] transition-colors flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0"
            >
              <Shield className="w-4 h-4 text-[#5B6B3A]" />
              <span>لوحة الإدارة</span>
            </Link>
          )}

          <Link
            href="/new"
            aria-label="أضف ورقة"
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#5B6B3A] text-white hover:bg-[#4A582E] active:scale-95 transition-all flex items-center gap-1.5 text-sm sm:text-base font-medium shadow-sm whitespace-nowrap shrink-0"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>أضف ورقة</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

