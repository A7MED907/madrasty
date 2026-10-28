import React from 'react';
import Link from 'next/link';
import { brand } from '@/config/brand';
import { Heart, Shield } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-16 pb-28 pt-6 border-t border-[#DFD7C8] text-center text-xs sm:text-sm text-[#6E6A61]">
      <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p dir="ltr" className="flex items-center justify-center gap-1.5 font-medium text-[#6E6A61]">
          <span>Made by</span>
          <a
            href={brand.footer.creditUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#5B6B3A] hover:text-[#4A582E] transition-colors"
          >
            Ahmed codes
          </a>
          <Heart className="w-3.5 h-3.5 fill-[#5B6B3A] text-[#5B6B3A] shrink-0 inline" />
        </p>

        <div className="flex items-center gap-3">
          <p>{brand.footer.licenseNote}</p>
          <span aria-hidden="true" className="text-[#DFD7C8]">|</span>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 font-semibold text-[#5B6B3A] hover:text-[#4A582E] transition-colors"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>لوحة الإدارة</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
