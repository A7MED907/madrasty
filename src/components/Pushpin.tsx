import React from 'react';

interface PushpinProps {
  color?: 'amber' | 'coral' | 'olive' | 'teal';
  className?: string;
}

const colorMap = {
  amber: {
    head: '#D49228',
    needle: '#9E9A90',
  },
  coral: {
    head: '#D94E34',
    needle: '#9E9A90',
  },
  olive: {
    head: '#5B6B3A',
    needle: '#9E9A90',
  },
  teal: {
    head: '#35726D',
    needle: '#9E9A90',
  },
};

export default function Pushpin({ color = 'coral', className = '' }: PushpinProps) {
  const c = colorMap[color] || colorMap.coral;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      {/* Subtle cast shadow on paper */}
      <div className="absolute top-2.5 w-3 h-1 rounded-full bg-black/10 blur-[0.8px]" />

      {/* Clean, simple, small round pin: plain filled circle head with a tiny highlight and short straight needle */}
      <svg
        width="16"
        height="18"
        viewBox="0 0 16 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 drop-shadow-xs"
      >
        {/* Short straight needle */}
        <line x1="8" y1="10" x2="8" y2="16.5" stroke={c.needle} strokeWidth="1.5" strokeLinecap="round" />
        {/* Plain filled circle head */}
        <circle cx="8" cy="7" r="5" fill={c.head} />
        {/* Tiny highlight dot on top-left of circle */}
        <circle cx="6.5" cy="5.5" r="1.3" fill="white" fillOpacity="0.75" />
      </svg>
    </div>
  );
}
