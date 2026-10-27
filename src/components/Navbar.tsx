'use client';

import React from 'react';
import Link from 'next/link';
import { brand } from '@/config/brand';
import { t } from '@/lib/i18n';
import { Plus } from 'lucide-react';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-[#2B2A26]/8 bg-[#F6F1E7]/90 backdrop-blur-md transition">
      <div className="mx-auto flex h-16 max-w-xl items-center justify-between px-4">
        {/* Wordmark Branding in display font - no placeholder logo box */}
        <Link href="/" className="inline-flex items-center">
          <span className="font-display text-2xl text-[#5B6B3A] tracking-wide leading-tight">
            {brand.name}
          </span>
        </Link>

        {/* Right side: direct '+' button to create a new post */}
        <div className="flex items-center gap-2">
          <Link
            href="/new"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5B6B3A] text-white shadow-sm hover:bg-[#47542C] active:scale-95 transition"
            aria-label={t.post.createNewTitle}
          >
            <Plus className="h-5 w-5 stroke-[2.5]" />
          </Link>
        </div>
      </div>
    </header>
  );
}
