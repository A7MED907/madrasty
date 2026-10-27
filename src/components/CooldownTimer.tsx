'use client';

import React, { useEffect, useState } from 'react';
import { formatArabicCooldown } from '@/lib/format-time';
import { t } from '@/lib/i18n';
import { Clock } from 'lucide-react';
import Pushpin from './Pushpin';

interface CooldownTimerProps {
  remainingSeconds: number;
  onFinish?: () => void;
}

export default function CooldownTimer({
  remainingSeconds: initialSeconds,
  onFinish,
}: CooldownTimerProps) {
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    setSeconds(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (seconds <= 0) {
      if (onFinish) onFinish();
      return;
    }

    const timer = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (onFinish) onFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [seconds, onFinish]);

  if (seconds <= 0) return null;

  return (
    <div className="relative flex items-center gap-3 rounded-2xl border border-[#D49228]/40 bg-[#FFF8DB] p-4 text-[#2B2A26] paper-shadow">
      <div className="absolute -top-3 right-8">
        <Pushpin color="amber" />
      </div>

      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D49228]/20 text-[#8C5A0A]">
        <Clock className="h-5 w-5 animate-pulse" />
      </div>
      <div className="flex-1">
        <h5 className="font-display text-base text-[#2B2A26] leading-snug">
          {t.post.cooldownTitle}
        </h5>
        <p className="text-xs text-[#6E6B63] leading-relaxed">
          {t.post.cooldownDescription}
        </p>
        <p className="mt-1 text-xs font-bold text-[#8C5A0A]">
          {t.post.cooldownRemaining}{' '}
          <span className="font-mono text-sm underline underline-offset-4 font-extrabold text-[#2B2A26]">
            {formatArabicCooldown(seconds)}
          </span>
        </p>
      </div>
    </div>
  );
}
