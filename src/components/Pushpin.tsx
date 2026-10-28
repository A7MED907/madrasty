import React from 'react';
import { ThumbtackSvg } from './ThumbtackSvg';

interface PushpinProps {
  color?: 'amber' | 'coral' | 'olive' | 'teal';
  className?: string;
}

const colorMap: Record<string, string> = {
  amber: '#D48C2A',
  coral: '#C85A42',
  olive: '#5B6B3A',
  teal: '#5B6B3A',
};

export default function Pushpin({ color = 'coral', className = 'w-6 h-6' }: PushpinProps) {
  const pinColor = colorMap[color] || '#C85A42';
  return (
    <div className="relative inline-flex items-center justify-center select-none pointer-events-none" aria-hidden="true">
      <ThumbtackSvg color={pinColor} className={className} />
    </div>
  );
}
