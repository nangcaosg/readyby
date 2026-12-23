import React from 'react';

interface ClosedFistIconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

/**
 * Crisp closed-fist outline SVG matching Lucide stroke weight so hand-calibration
 * and Precision Mode visuals accurately depict a compact closed fist ("nắm tay khép gọn").
 */
export const ClosedFistIcon: React.FC<ClosedFistIconProps> = ({
  className = 'h-4 w-4',
  ...rest
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    {...rest}
  >
    {/* Four compact curled knuckles */}
    <path d="M6.5 11V7.5a1.5 1.5 0 0 1 3 0V11" />
    <path d="M9.5 11V6.8a1.5 1.5 0 0 1 3 0V11" />
    <path d="M12.5 11V7.2a1.5 1.5 0 0 1 3 0V11" />
    <path d="M15.5 11V8.2a1.5 1.5 0 0 1 3 0v4.3" />
    {/* Thumb tucked across front of closed fist */}
    <path d="M6.5 11.2h5.2a1.8 1.8 0 0 1 1.8 1.8v.2a1.8 1.8 0 0 1-1.8 1.8H8.2" />
    {/* Outer fist palm & wrist base */}
    <path d="M6.5 10.5v4.2a5.3 5.3 0 0 0 5.3 5.3h1.4a5.3 5.3 0 0 0 5.3-5.3v-2.2" />
  </svg>
);
