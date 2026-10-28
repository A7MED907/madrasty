import React from 'react';
import { brand } from '@/config/brand';

export default function Footer() {
  return (
    <footer className="mt-16 pb-28 pt-6 border-t border-[#DFD7C8] text-center text-xs sm:text-sm text-[#6E6A61]">
      <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
        <p>{brand.footer.licenseNote}</p>
        <p dir="ltr">
          <a
            href={brand.footer.creditUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#2B2A26] hover:text-[#5B6B3A] underline underline-offset-4 transition-colors"
          >
            {brand.footer.creditText}
          </a>
        </p>
      </div>
    </footer>
  );
}
