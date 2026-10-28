import React from 'react';

export function ThumbtackSvg({
  color = '#C85A42',
  className = 'w-6 h-6',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      {/* Subtle contact shadow on the paper */}
      <ellipse cx="12" cy="20" rx="3.2" ry="1.2" fill="#2B2A26" opacity="0.18" />
      {/* Short straight metallic needle */}
      <line
        x1="12"
        y1="13"
        x2="12"
        y2="20"
        stroke="#7A756C"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Plain round thumbtack head */}
      <circle
        cx="12"
        cy="8.5"
        r="6"
        fill={color}
        stroke="#2B2A26"
        strokeWidth="1.4"
      />
      {/* Tiny specular highlight */}
      <circle cx="9.8" cy="6.5" r="1.7" fill="#FFFFFF" opacity="0.7" />
    </svg>
  );
}

export default ThumbtackSvg;

