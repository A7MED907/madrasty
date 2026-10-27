import React from 'react';
import { brand } from '@/config/brand';
import { Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-12 mb-6 text-center text-xs text-[#6E6B63] space-y-1.5 select-none">
      <p className="flex items-center justify-center gap-1.5 font-medium" dir="ltr">
        <Heart className="h-3 w-3 fill-[#E0654B] text-[#E0654B] inline shrink-0" />
        <span>Made by</span>
        <a
          href={brand.creator.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-[#5B6B3A] hover:text-[#47542C] transition"
        >
          {brand.creator.name}
        </a>
      </p>
      <p className="text-[11px] text-[#6E6B63]/80">
        مشروع مفتوح المصدر تحت ترخيص{' '}
        <span className="font-semibold text-[#2B2A26]">MIT License</span>
      </p>
    </footer>
  );
}
