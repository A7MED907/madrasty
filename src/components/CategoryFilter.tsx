'use client';

import React from 'react';
import { PostCategory } from '@/types/database';
import { t } from '@/lib/i18n';
import { Sparkles, Search, AlertCircle, Lightbulb } from 'lucide-react';

interface CategoryFilterProps {
  selectedCategory: PostCategory | 'all';
  onSelect: (category: PostCategory | 'all') => void;
}

export default function CategoryFilter({
  selectedCategory,
  onSelect,
}: CategoryFilterProps) {
  const tabs = [
    { id: 'all' as const, label: t.categories.all, icon: Sparkles, color: 'text-[#5B6B3A]' },
    { id: 'lost' as const, label: t.categories.lost, icon: Search, color: 'text-[#D49228]' },
    { id: 'complaint' as const, label: t.categories.complaint, icon: AlertCircle, color: 'text-[#E0654B]' },
    { id: 'suggestion' as const, label: t.categories.suggestion, icon: Lightbulb, color: 'text-[#5B6B3A]' },
  ];

  return (
    <div className="no-scrollbar flex w-full gap-2 overflow-x-auto py-1">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isSelected = selectedCategory === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => onSelect(tab.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-display tracking-wide transition-all active:scale-95 ${
              isSelected
                ? 'bg-[#5B6B3A] text-white shadow-xs ring-1 ring-[#5B6B3A]/30'
                : 'border border-[#2B2A26]/10 bg-white/70 text-[#6E6B63] hover:border-[#5B6B3A]/30 hover:bg-white hover:text-[#2B2A26]'
            }`}
          >
            <Icon className={`h-3.5 w-3.5 ${isSelected ? 'text-white' : tab.color}`} />
            <span className="text-sm">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
