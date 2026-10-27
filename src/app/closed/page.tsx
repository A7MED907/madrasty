'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { t } from '@/lib/i18n';
import { brand } from '@/config/brand';
import Pushpin from '@/components/Pushpin';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { SchoolGateState } from '@/lib/school-hours';

function ClosedGateContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const stateParam = (searchParams.get('state') as SchoolGateState) || 'before_open';
  const openTimeParam = searchParams.get('open') || '07:00';
  const targetParam = searchParams.get('target');

  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (targetParam) {
      const diff = Math.max(0, Math.floor((parseInt(targetParam, 10) - Date.now()) / 1000));
      return diff;
    }
    return 3600; // default 1h fallback
  });

  // Client Countdown with auto-refresh when opening time arrives
  useEffect(() => {
    if (secondsLeft <= 0) {
      // Auto-refresh without polling spam
      const timer = setTimeout(() => {
        window.location.href = '/';
      }, 1000);
      return () => clearTimeout(timer);
    }

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          window.location.href = '/';
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsLeft]);

  // Format seconds to hh:mm:ss
  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  return (
    <div className="min-h-screen w-full bg-[#F6F1E7] text-[#2B2A26] flex flex-col justify-between p-4 sm:p-6 select-none relative overflow-hidden">
      {/* Top Header bar with School brand wordmark */}
      <header className="mx-auto w-full max-w-4xl flex items-center justify-between py-2">
        <div>
          <span className="font-display text-2xl text-[#5B6B3A]">{brand.name}</span>
        </div>
      </header>

      {/* Main Center Stage Card */}
      <main className="mx-auto w-full max-w-lg my-auto py-6">
        <div className="relative rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-8 sm:p-10 paper-shadow-lifted text-center">
          {/* Top Pushpin */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <Pushpin color={stateParam === 'after_close' ? 'coral' : 'amber'} />
          </div>

          {/* ================================================================= */}
          {/* ANIMATION 1: BEFORE OPEN (Within 4 hours of opening) - STRETCHING */}
          {/* ================================================================= */}
          {stateParam === 'before_open' && (
            <div className="mx-auto mb-6 flex flex-col items-center justify-center">
              <svg
                viewBox="0 0 200 200"
                className="w-44 h-44 drop-shadow-sm"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <style>{`
                  @keyframes stretch-body {
                    0%, 100% { transform: translateY(0) scaleY(1); }
                    50% { transform: translateY(-6px) scaleY(1.05); }
                  }
                  @keyframes stretch-left-arm {
                    0%, 100% { transform: rotate(0deg); }
                    50% { transform: rotate(-35deg) translate(-5px, -15px); }
                  }
                  @keyframes stretch-right-arm {
                    0%, 100% { transform: rotate(0deg); }
                    50% { transform: rotate(35deg) translate(5px, -15px); }
                  }
                  @keyframes yawn-mouth {
                    0%, 100% { r: 3px; }
                    50% { r: 9px; }
                  }
                  @keyframes sleepy-squint {
                    0%, 100% { transform: scaleY(1); }
                    50% { transform: scaleY(0.2); }
                  }
                  .stretch-body-anim { animation: stretch-body 3s ease-in-out infinite; transform-origin: bottom center; }
                  .stretch-l-arm { animation: stretch-left-arm 3s ease-in-out infinite; transform-origin: 75px 105px; }
                  .stretch-r-arm { animation: stretch-right-arm 3s ease-in-out infinite; transform-origin: 125px 105px; }
                  .yawn-anim { animation: yawn-mouth 3s ease-in-out infinite; }
                  .squint-anim { animation: sleepy-squint 3s ease-in-out infinite; transform-origin: center; }
                `}</style>

                {/* Sun rising softly in background */}
                <circle cx="160" cy="50" r="22" fill="#FDE68A" opacity="0.6" />
                <path d="M160 20V12M160 88V80M125 50H117M198 50H190" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />

                {/* Character Group */}
                <g className="stretch-body-anim">
                  {/* Left Arm stretching up */}
                  <g className="stretch-l-arm">
                    <path d="M75 105C60 90 45 65 52 50C56 42 66 50 70 70" stroke="#5B6B3A" strokeWidth="12" strokeLinecap="round" />
                    <circle cx="50" cy="48" r="7" fill="#E8BD9B" />
                  </g>

                  {/* Right Arm stretching up */}
                  <g className="stretch-r-arm">
                    <path d="M125 105C140 90 155 65 148 50C144 42 134 50 130 70" stroke="#5B6B3A" strokeWidth="12" strokeLinecap="round" />
                    <circle cx="150" cy="48" r="7" fill="#E8BD9B" />
                  </g>

                  {/* Body (Olive School Sweater) */}
                  <path d="M72 105C72 90 85 85 100 85C115 85 128 90 128 105V155C128 162 122 168 114 168H86C78 168 72 162 72 155V105Z" fill="#5B6B3A" />
                  <path d="M92 88L100 102L108 88" stroke="#F6F1E7" strokeWidth="3" strokeLinecap="round" />

                  {/* Head */}
                  <circle cx="100" cy="72" r="26" fill="#F3CCA8" />

                  {/* Messy Morning Hair */}
                  <path d="M76 68C74 50 85 42 100 42C115 42 126 50 124 68C120 48 108 46 100 48C92 46 80 48 76 68Z" fill="#2B2A26" />
                  <path d="M85 45L80 36C80 36 90 40 93 45" fill="#2B2A26" />

                  {/* Sleepy Eyes (Happy morning arcs / squinting) */}
                  <g className="squint-anim">
                    <path d="M88 70C90 67 95 67 97 70" stroke="#2B2A26" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M103 70C105 67 110 67 112 70" stroke="#2B2A26" strokeWidth="2.5" strokeLinecap="round" />
                  </g>

                  {/* Yawning Mouth */}
                  <ellipse cx="100" cy="80" rx="4" ry="6" fill="#881337" className="yawn-anim" />

                  {/* Rosy morning cheeks */}
                  <circle cx="86" cy="76" r="3.5" fill="#E0654B" opacity="0.4" />
                  <circle cx="114" cy="76" r="3.5" fill="#E0654B" opacity="0.4" />
                </g>

                {/* Little Morning Steam / Yawn Particles */}
                <path d="M115 62C120 58 122 52 128 50" stroke="#6E6B63" strokeWidth="1.5" strokeDasharray="2 2" strokeLinecap="round" opacity="0.5" />
              </svg>
            </div>
          )}

          {/* ================================================================= */}
          {/* ANIMATION 2: AFTER CLOSE UNTIL MIDNIGHT - TIRED WAVING GOODNIGHT  */}
          {/* ================================================================= */}
          {stateParam === 'after_close' && (
            <div className="mx-auto mb-6 flex flex-col items-center justify-center">
              <svg
                viewBox="0 0 200 200"
                className="w-44 h-44 drop-shadow-sm"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <style>{`
                  @keyframes wave-hand {
                    0%, 100% { transform: rotate(0deg); }
                    25% { transform: rotate(-20deg); }
                    75% { transform: rotate(20deg); }
                  }
                  @keyframes weary-bob {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(4px); }
                  }
                  @keyframes star-twinkle {
                    0%, 100% { opacity: 0.3; transform: scale(0.8); }
                    50% { opacity: 1; transform: scale(1.2); }
                  }
                  .wave-anim { animation: wave-hand 1.8s ease-in-out infinite; transform-origin: 132px 108px; }
                  .weary-anim { animation: weary-bob 2.5s ease-in-out infinite; transform-origin: center; }
                  .star-1 { animation: star-twinkle 2s ease-in-out infinite; }
                  .star-2 { animation: star-twinkle 2s ease-in-out 1s infinite; }
                `}</style>

                {/* Crescent Moon & Stars */}
                <path d="M45 42C45 54 36 63 24 63C22 63 20 62.5 18 62C24 68 33 71 42 68C51 65 56 55 54 45C53.5 44 49 42 45 42Z" fill="#FBBF24" opacity="0.8" />
                <circle cx="68" cy="36" r="2.5" fill="#F59E0B" className="star-1" />
                <circle cx="165" cy="55" r="3" fill="#F59E0B" className="star-2" />

                {/* Character Group */}
                <g className="weary-anim">
                  {/* Backpack peeking from behind */}
                  <rect x="68" y="98" width="18" height="38" rx="8" fill="#E0654B" />

                  {/* Body */}
                  <path d="M78 108C78 95 88 90 100 90C112 90 122 95 122 108V155C122 162 116 168 108 168H92C84 168 78 162 78 155V108Z" fill="#5B6B3A" />

                  {/* Left Arm resting tiredly in pocket */}
                  <path d="M80 108C72 118 72 135 84 142" stroke="#5B6B3A" strokeWidth="10" strokeLinecap="round" />

                  {/* Right Arm Waving Goodbye */}
                  <g className="wave-anim">
                    <path d="M120 108C132 100 144 86 142 68" stroke="#5B6B3A" strokeWidth="10" strokeLinecap="round" />
                    <circle cx="143" cy="64" r="7" fill="#F3CCA8" />
                    {/* Waving motion lines */}
                    <path d="M154 58C156 63 156 68 154 73" stroke="#D49228" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
                  </g>

                  {/* Head slightly tilted */}
                  <circle cx="100" cy="74" r="25" fill="#F3CCA8" />

                  {/* Hair */}
                  <path d="M78 72C76 56 86 46 100 46C114 46 124 56 122 72C118 54 108 52 100 53C92 52 82 54 78 72Z" fill="#2B2A26" />

                  {/* Tired drooping eyes (satisfied smile) */}
                  <path d="M89 72C91 75 96 75 98 72" stroke="#2B2A26" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M104 72C106 75 111 75 113 72" stroke="#2B2A26" strokeWidth="2.5" strokeLinecap="round" />

                  {/* Small sweet tired smile */}
                  <path d="M96 82C99 84 103 84 106 82" stroke="#2B2A26" strokeWidth="2" strokeLinecap="round" />

                  {/* Rosy Cheeks */}
                  <circle cx="88" cy="78" r="3" fill="#E0654B" opacity="0.3" />
                  <circle cx="114" cy="78" r="3" fill="#E0654B" opacity="0.3" />
                </g>
              </svg>
            </div>
          )}

          {/* ================================================================= */}
          {/* ANIMATION 3: MIDNIGHT UNTIL 4H BEFORE OPEN - SLEEPING & DREAMING  */}
          {/* Wakes up every few seconds, checks watch, looks around, sleeps!  */}
          {/* ================================================================= */}
          {stateParam === 'deep_night' && (
            <div className="mx-auto mb-6 flex flex-col items-center justify-center">
              <svg
                viewBox="0 0 220 180"
                className="w-52 h-44 drop-shadow-sm"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <style>{`
                  /* 8s Master Loop:
                     0-4s: Sleeping calmly, Z's floating
                     4-5s: Head pops up, eyes open!
                     5-6s: Arm brings wristwatch to face, checks watch, looks around
                     6-7s: Sighs, head drops back to pillow
                     7-8s: Eyes close, back to sleeping */
                  @keyframes sleep-dream-cycle {
                    0%, 38%, 88%, 100% {
                      transform: rotate(0deg) translateY(0);
                    }
                    45%, 75% {
                      transform: rotate(-18deg) translateY(-14px);
                    }
                  }
                  @keyframes watch-arm-cycle {
                    0%, 42%, 82%, 100% {
                      transform: rotate(0deg);
                      opacity: 0;
                    }
                    48%, 78% {
                      transform: rotate(-35deg) translate(-12px, -8px);
                      opacity: 1;
                    }
                  }
                  @keyframes eyes-cycle {
                    0%, 40%, 82%, 100% {
                      opacity: 0; /* eyes closed */
                    }
                    44%, 78% {
                      opacity: 1; /* wide awake eyes */
                    }
                  }
                  @keyframes closed-eyes-cycle {
                    0%, 40%, 82%, 100% {
                      opacity: 1;
                    }
                    44%, 78% {
                      opacity: 0;
                    }
                  }
                  @keyframes float-z1 {
                    0% { opacity: 0; transform: translate(0, 0) scale(0.6); }
                    40% { opacity: 1; }
                    80% { opacity: 0; transform: translate(12px, -24px) scale(1); }
                    100% { opacity: 0; }
                  }
                  @keyframes float-z2 {
                    0% { opacity: 0; transform: translate(0, 0) scale(0.6); }
                    40% { opacity: 1; }
                    80% { opacity: 0; transform: translate(18px, -32px) scale(1.3); }
                    100% { opacity: 0; }
                  }
                  @keyframes dream-pulse {
                    0%, 100% { transform: scale(1) translateY(0); }
                    50% { transform: scale(1.06) translateY(-3px); }
                  }

                  .dream-cloud { animation: dream-pulse 3s ease-in-out infinite; transform-origin: 165px 38px; }
                  .z-anim-1 { animation: float-z1 3s ease-in infinite 0.3s; }
                  .z-anim-2 { animation: float-z2 3s ease-in infinite 1.2s; }
                  .sleep-cycle-head { animation: sleep-dream-cycle 7.5s ease-in-out infinite; transform-origin: 90px 120px; }
                  .watch-arm-anim { animation: watch-arm-cycle 7.5s ease-in-out infinite; transform-origin: 100px 125px; }
                  .awake-eyes { animation: eyes-cycle 7.5s ease-in-out infinite; }
                  .asleep-eyes { animation: closed-eyes-cycle 7.5s ease-in-out infinite; }
                `}</style>

                {/* Dream Bubble and Floating Z's */}
                <g className="dream-cloud">
                  {/* Little connector dots */}
                  <circle cx="138" cy="52" r="3" fill="#D49228" opacity="0.5" />
                  <circle cx="147" cy="42" r="4.5" fill="#D49228" opacity="0.6" />
                  {/* Dream Cloud */}
                  <path d="M165 44C161 44 158 41 158 37C158 34 160 31 163 30C163 26 167 22 172 22C175 22 178 24 180 26C182 24 185 23 188 24C193 25 196 29 196 34C198 35 200 37 200 40C200 44 196 47 192 47H165C163 47 165 44 165 44Z" fill="#EFF6EC" stroke="#5B6B3A" strokeWidth="1.5" />
                  {/* Dream item inside cloud: A little glowing 100% A+ school test or pencil */}
                  <path d="M172 38L184 28M184 28L188 32M184 28L178 26" stroke="#5B6B3A" strokeWidth="2" strokeLinecap="round" />
                </g>

                {/* Floating Sleep Z's */}
                <text x="122" y="70" fill="#8C5A0A" fontSize="13" fontWeight="bold" fontFamily="monospace" className="z-anim-1">Z</text>
                <text x="135" y="60" fill="#5B6B3A" fontSize="17" fontWeight="bold" fontFamily="monospace" className="z-anim-2">Z</text>

                {/* Bed Frame & Headboard */}
                <rect x="25" y="125" width="165" height="12" rx="4" fill="#8C5A0A" opacity="0.8" />
                <rect x="25" y="85" width="12" height="52" rx="4" fill="#8C5A0A" opacity="0.9" />
                <rect x="178" y="110" width="12" height="27" rx="4" fill="#8C5A0A" opacity="0.9" />

                {/* Pillow */}
                <ellipse cx="62" cy="115" rx="22" ry="14" fill="#FFFFFF" stroke="#2B2A26" strokeWidth="1.5" />

                {/* Body Under Cozy Quilt Blanket */}
                <path d="M75 110C85 106 130 106 175 115V132H75V110Z" fill="#5B6B3A" />
                {/* Quilt pattern lines */}
                <path d="M95 110L85 132M120 108L110 132M145 110L135 132M170 114L160 132" stroke="#47542C" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />

                {/* Head (Animated: sleeps then lifts up to check watch) */}
                <g className="sleep-cycle-head">
                  {/* Face */}
                  <circle cx="68" cy="104" r="18" fill="#F3CCA8" />

                  {/* Nightcap / Messy Hair */}
                  <path d="M52 100C50 86 58 78 72 78C82 78 88 84 86 98C82 85 74 83 68 84C62 83 55 85 52 100Z" fill="#2B2A26" />
                  {/* Nightcap cone drooping back */}
                  <path d="M72 78C72 78 95 65 105 72C108 74 105 82 98 80L85 82" fill="#E0654B" />
                  <circle cx="106" cy="74" r="4" fill="#F6F1E7" />

                  {/* Asleep Eyes (Curved happy shut lines) */}
                  <g className="asleep-eyes">
                    <path d="M60 104C62 106 66 106 68 104" stroke="#2B2A26" strokeWidth="2" strokeLinecap="round" />
                    <path d="M72 104C74 106 78 106 80 104" stroke="#2B2A26" strokeWidth="2" strokeLinecap="round" />
                  </g>

                  {/* Awake Eyes (Surprised blinking circles looking at wrist) */}
                  <g className="awake-eyes">
                    <circle cx="64" cy="103" r="3" fill="#2B2A26" />
                    <circle cx="76" cy="103" r="3" fill="#2B2A26" />
                    <circle cx="65" cy="102" r="1" fill="#FFFFFF" />
                    <circle cx="77" cy="102" r="1" fill="#FFFFFF" />
                    {/* Surprised tiny mouth */}
                    <circle cx="70" cy="112" r="2" fill="#881337" />
                  </g>
                </g>

                {/* Arm with Wristwatch (Animates up when checking watch) */}
                <g className="watch-arm-anim">
                  <path d="M85 120C82 110 74 102 68 98" stroke="#5B6B3A" strokeWidth="8" strokeLinecap="round" />
                  {/* Hand */}
                  <circle cx="66" cy="95" r="5" fill="#F3CCA8" />
                  {/* Wristwatch */}
                  <rect x="68" y="96" width="6" height="8" rx="2" fill="#2B2A26" />
                  <circle cx="71" cy="100" r="3.5" fill="#FBBF24" />
                </g>
              </svg>
            </div>
          )}

          {/* Heading Text */}
          <h1 className="font-display text-3xl sm:text-4xl text-[#2B2A26] tracking-wide mb-2">
            {stateParam === 'after_close'
              ? t.gate.afterCloseTitle
              : t.gate.beforeOpenTitle}
          </h1>

          {/* Opening Details Subtitle */}
          <p className="text-sm font-semibold text-[#5B6B3A] mb-4">
            {stateParam === 'after_close' ? (
              <span>
                {t.gate.seeYouTomorrow} <strong>{openTimeParam}</strong> {t.gate.opensAtSuffix}
              </span>
            ) : (
              <span>
                {t.gate.opensAtPrefix} <strong>{openTimeParam}</strong> {t.gate.opensAtSuffix}
              </span>
            )}
          </p>

          <p className="text-xs text-[#6E6B63] max-w-sm mx-auto mb-6 leading-relaxed">
            {t.gate.closedNotice}
          </p>

          {/* Countdown Display Box */}
          <div className="rounded-2xl border border-[#5B6B3A]/20 bg-[#F6F1E7]/80 p-4 mb-6">
            <span className="text-xs font-bold text-[#6E6B63] block mb-2">
              {t.gate.autoRefreshIn}
            </span>
            <div className="flex items-center justify-center gap-2 font-mono text-2xl font-bold text-[#2B2A26]">
              <div className="flex flex-col items-center">
                <span className="rounded-xl bg-white px-3 py-1.5 shadow-xs">
                  {hours.toString().padStart(2, '0')}
                </span>
                <span className="text-[10px] text-[#6E6B63] mt-1 font-sans">ساعة</span>
              </div>
              <span className="-mt-4 text-[#5B6B3A]">:</span>
              <div className="flex flex-col items-center">
                <span className="rounded-xl bg-white px-3 py-1.5 shadow-xs">
                  {minutes.toString().padStart(2, '0')}
                </span>
                <span className="text-[10px] text-[#6E6B63] mt-1 font-sans">دقيقة</span>
              </div>
              <span className="-mt-4 text-[#5B6B3A]">:</span>
              <div className="flex flex-col items-center">
                <span className="rounded-xl bg-white px-3 py-1.5 shadow-xs text-[#E0654B]">
                  {seconds.toString().padStart(2, '0')}
                </span>
                <span className="text-[10px] text-[#6E6B63] mt-1 font-sans">ثانية</span>
              </div>
            </div>
          </div>

          {/* Direct Return Button if already opened */}
          <button
            onClick={() => {
              window.location.href = '/';
            }}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#5B6B3A] py-3 text-sm font-display text-white shadow-md hover:bg-[#47542C] transition active:scale-98"
          >
            <span>{t.feed.refresh}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </main>

      {/* Footer with Admin Access link */}
      <footer className="mx-auto w-full max-w-lg text-center pt-2">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6E6B63] hover:text-[#5B6B3A] transition"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#5B6B3A]" />
          <span>{t.gate.adminAccess}</span>
        </Link>
      </footer>
    </div>
  );
}

export default function ClosedGatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#F6F1E7] flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#5B6B3A] border-t-transparent" />
        </div>
      }
    >
      <ClosedGateContent />
    </Suspense>
  );
}
