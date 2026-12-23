import React, { useId } from 'react';

interface GrowingLeafSvgProps {
  percent: number; // 0 .. 100+
}

export const GrowingLeafSvg: React.FC<GrowingLeafSvgProps> = ({ percent }) => {
  const clipId = useId();
  const clamped = Math.max(0, Math.min(100, percent));
  const stage: 'low' | 'mid' | 'full' =
    clamped <= 30 ? 'low' : clamped <= 75 ? 'mid' : 'full';

  // Water fill top Y inside 64x64 circle (circle spans y=4..60, height=56)
  const fillTopY = 58 - (clamped / 100) * 44;

  const leafMainColor = stage === 'low' ? '#8CB29E' : '#2F7D63';
  const leafAccentColor = stage === 'low' ? '#B2CEBE' : '#4BA886';
  const stemColor = stage === 'low' ? '#7FA692' : '#246650';
  const leafTransform =
    stage === 'low'
      ? 'translate(0, 3) rotate(-12 32 48) scale(0.88)'
      : stage === 'mid'
        ? 'translate(0, 0) rotate(0 32 48) scale(0.98)'
        : 'translate(0, -1) rotate(0 32 48) scale(1.05)';

  return (
    <div
      className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#3B9AE1]/25 bg-[#F2F9FE] shadow-inner"
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="h-15 w-15 overflow-visible">
        <defs>
          <clipPath id={clipId}>
            <circle cx="32" cy="32" r="28" />
          </clipPath>
        </defs>

        {/* Soft circular water backdrop */}
        <circle cx="32" cy="32" r="28" fill="#F2F9FE" />

        {/* Rising Animated Water Fill Wave */}
        <g clipPath={`url(#${clipId})`}>
          <g
            style={{
              transform: `translateY(${fillTopY}px)`,
              transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Back translucent wave */}
            <g className="animate-water-wave" style={{ animationDuration: '6s' }}>
              <path
                d="M0 3 Q16 -2 32 3 T64 3 T96 3 T128 3 L128 60 L0 60 Z"
                fill="#3B9AE1"
                fillOpacity="0.22"
              />
            </g>
            {/* Front calm sky-blue wave */}
            <g className="animate-water-wave">
              <path
                d="M0 4 Q16 8 32 4 T64 4 T96 4 T128 4 L128 60 L0 60 Z"
                fill="#3B9AE1"
                fillOpacity="0.34"
              />
            </g>
          </g>
        </g>

        {/* ReadyBy Sprout / Growing Leaf */}
        <g
          style={{
            transform: leafTransform,
            transformOrigin: '32px 48px',
            transition: 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Main stem */}
          <path
            d="M32 50 C32 41, 32 34, 32 25"
            stroke={stemColor}
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />

          {/* Left Leaf */}
          <path
            d="M32 38 C23 38, 17 31, 18 23 C25 23, 31 28, 32 38 Z"
            fill={leafAccentColor}
          />
          <path
            d="M31 37 C26 33, 23 29, 20.5 25.5"
            stroke="#FAF9F6"
            strokeOpacity="0.65"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />

          {/* Right Leaf */}
          <path
            d="M32 35 C41 34, 47 27, 46 19 C38.5 19.5, 33 25, 32 35 Z"
            fill={leafMainColor}
          />
          <path
            d="M33 34 C37.5 30, 40.5 26, 43.5 22"
            stroke="#FAF9F6"
            strokeOpacity="0.7"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />

          {/* Blooming center crown leaf at 76%+ */}
          {stage === 'full' && (
            <path
              d="M32 26 C27 20, 28 13, 32 10 C36 13, 37 20, 32 26 Z"
              fill="#3EA07E"
            />
          )}
        </g>

        {/* Soft Celebratory Sparkles at 76%+ */}
        {stage === 'full' && (
          <>
            <path
              d="M15 14 L16.2 17 L19.2 18.2 L16.2 19.4 L15 22.4 L13.8 19.4 L10.8 18.2 L13.8 17 Z"
              fill="#E5A13B"
              className="animate-leaf-sparkle"
            />
            <path
              d="M50 12 L51 14.3 L53.3 15.3 L51 16.3 L50 18.6 L49 16.3 L46.7 15.3 L49 14.3 Z"
              fill="#3B9AE1"
              className="animate-leaf-sparkle"
              style={{ animationDelay: '0.7s' }}
            />
            <circle
              cx="52"
              cy="28"
              r="2"
              fill="#E5A13B"
              fillOpacity="0.8"
              className="animate-leaf-sparkle"
              style={{ animationDelay: '1.2s' }}
            />
          </>
        )}

        {/* Crisp glass ring highlight */}
        <circle
          cx="32"
          cy="32"
          r="28"
          fill="none"
          stroke={stage === 'full' ? '#2F7D63' : '#3B9AE1'}
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
};
