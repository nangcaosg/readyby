import React from 'react';
import type { RewardAccent, RewardBadgeId } from '../../services/rewardsEngine';

interface RewardTokenSvgProps {
  id: RewardBadgeId;
  accent: RewardAccent;
  unlocked: boolean;
  size?: 'sm' | 'lg';
}

const PALETTE: Record<
  RewardAccent,
  {
    bgOuter: string;
    bgInner: string;
    ring: string;
    stroke: string;
    accentFill: string;
    highlight: string;
  }
> = {
  sage: {
    bgOuter: '#E7F4EE',
    bgInner: '#F6FBF8',
    ring: '#2F7D63',
    stroke: '#225E4A',
    accentFill: '#56A888',
    highlight: '#BCE3D2',
  },
  sky: {
    bgOuter: '#E8F4FD',
    bgInner: '#F5FAFE',
    ring: '#3B9AE1',
    stroke: '#1F6DA8',
    accentFill: '#6DBAF0',
    highlight: '#C6E4FA',
  },
  amber: {
    bgOuter: '#FDF4E3',
    bgInner: '#FFFBF3',
    ring: '#E5A13B',
    stroke: '#9A6518',
    accentFill: '#F0BC65',
    highlight: '#F8DFB0',
  },
};

const LOCKED_PALETTE = {
  bgOuter: '#F2F0E9',
  bgInner: '#FAF9F6',
  ring: '#D1CCC0',
  stroke: '#969C98',
  accentFill: '#C5C2B8',
  highlight: '#E7E4DC',
};

/**
 * Calm, editorial botanical/wellness medallion SVG for each of the 8 ReadyBy milestones.
 */
export const RewardTokenSvg: React.FC<RewardTokenSvgProps> = ({
  id,
  accent,
  unlocked,
  size = 'sm',
}) => {
  const p = unlocked ? PALETTE[accent] : LOCKED_PALETTE;
  const dim = size === 'lg' ? 'h-20 w-20' : 'h-12 w-12';

  const renderEmblem = () => {
    switch (id) {
      case 'sugar_free_7':
        return (
          <g stroke={p.stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Pure botanical tea leaf + gentle sparkle */}
            <path
              d="M20 39c0-11 7.5-18.5 19-19-0.5 11.5-8 19-19 19Z"
              fill={p.highlight}
            />
            <path d="M19 40c4-5 9.5-10.5 16-14" />
            <circle cx="38" cy="36" r="2.2" fill={p.accentFill} stroke="none" />
          </g>
        );

      case 'sugar_free_14':
        return (
          <g stroke={p.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Double botanical laurel framing a clear blossom */}
            <path d="M18 37c-3-4.5-3-11 1.5-16" />
            <path d="M40 37c3-4.5 3-11-1.5-16" />
            <path d="M29 19c4 4 6 8.5 0 15-6-6.5-4-11 0-15Z" fill={p.highlight} />
            <path d="M23 39h12" />
            <circle cx="29" cy="27" r="2" fill={p.ring} stroke="none" />
          </g>
        );

      case 'hydration_streak_5':
        return (
          <g stroke={p.stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Serene water drop with inner wave */}
            <path
              d="M29 16c-5 7.5-9.5 12-9.5 17a9.5 9.5 0 1 0 19 0c0-5-4.5-9.5-9.5-17Z"
              fill={p.highlight}
            />
            <path d="M23.5 34.5c1.5 1.8 4 2.5 6.5 2" />
          </g>
        );

      case 'hydration_master_14':
        return (
          <g stroke={p.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Triple water ripple + crowned droplet */}
            <path
              d="M29 15c-3.5 5-6.5 8.2-6.5 11.5a6.5 6.5 0 1 0 13 0c0-3.3-3-6.5-6.5-11.5Z"
              fill={p.highlight}
            />
            <path d="M18 36.5c2.8-1.6 5.6-1.6 8.4 0 2.8 1.6 5.6 1.6 8.4 0 1.8-1 3.5-1.3 5.2-0.8" />
            <path d="M21 41c2.5-1.2 5.5-1.2 8 0s5.5 1.2 8 0" opacity="0.7" />
          </g>
        );

      case 'goal_reached_1':
        return (
          <g stroke={p.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Calm sunrise summit & milestone flag */}
            <path d="M16 39l9-13 6 8 4-5 7 10H16Z" fill={p.highlight} />
            <path d="M25 26v-9l7 2.8-7 2.7" fill={p.accentFill} />
          </g>
        );

      case 'goal_reached_2':
        return (
          <g stroke={p.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Twin calm wellness stars inside crest */}
            <path
              d="M24.5 18l2.2 5.2 5.3.5-4 3.5 1.2 5.3-4.7-2.8-4.7 2.8 1.2-5.3-4-3.5 5.3-.5L24.5 18Z"
              fill={p.highlight}
            />
            <path
              d="M36.5 27l1.5 3.4 3.5.3-2.6 2.3.8 3.5-3.2-1.8-3.2 1.8.8-3.5-2.6-2.3 3.5-.3 1.5-3.4Z"
              fill={p.accentFill}
            />
          </g>
        );

      case 'green_plate_3':
        return (
          <g stroke={p.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Botanical trio of leaves over a calm plate arc */}
            <path d="M29 36V22" />
            <path d="M29 22c-3.5-4.5-8.5-4.5-10 0 1.5 4.5 6.5 4.5 10 0Z" fill={p.highlight} />
            <path d="M29 24c3.5-4.5 8.5-4.5 10 0-1.5 4.5-6.5 4.5-10 0Z" fill={p.highlight} />
            <path d="M29 22c-2-5.5 2-8 0-8 2 0-2 2.5 0 8Z" />
            <path d="M18 37.5c3.5 2.5 18.5 2.5 22 0" />
          </g>
        );

      case 'precision_starter':
        return (
          <g stroke={p.stroke} strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Compact closed fist + subtle measurement scale ticks */}
            <path d="M21 28v-4a1.9 1.9 0 0 1 3.8 0v4" />
            <path d="M24.8 28v-4.8a1.9 1.9 0 0 1 3.8 0V28" />
            <path d="M28.6 28v-4.4a1.9 1.9 0 0 1 3.8 0V28" />
            <path d="M32.4 28v-3.2a1.9 1.9 0 0 1 3.8 0v5.3" />
            <path
              d="M21 28.2h6.2a2.1 2.1 0 0 1 2.1 2.1v.2a2.1 2.1 0 0 1-2.1 2.1h-4.2"
              fill={p.highlight}
            />
            <path d="M21 27.5v4.5a6.2 6.2 0 0 0 6.2 6.2h2.8a6.2 6.2 0 0 0 6.2-6.2v-2.2" />
            {/* Tiny calibration ticks */}
            <path d="M16 41h26" opacity="0.6" />
            <path d="M19 39.5v3M29 39.5v3M39 39.5v3" opacity="0.6" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 58 58"
      className={`${dim} shrink-0 transition-transform duration-300`}
      aria-hidden="true"
    >
      {/* Outer botanical medallion */}
      <circle cx="29" cy="29" r="27" fill={p.bgOuter} />
      {/* Subtle dashed/solid inner wellness ring */}
      <circle
        cx="29"
        cy="29"
        r="23"
        fill={p.bgInner}
        stroke={p.ring}
        strokeWidth={unlocked ? '1.75' : '1.4'}
        strokeDasharray={unlocked ? undefined : '3 3'}
        strokeOpacity={unlocked ? 0.65 : 0.7}
      />
      {renderEmblem()}
    </svg>
  );
};
