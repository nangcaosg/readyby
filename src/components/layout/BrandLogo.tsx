import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'h-8 w-8' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <rect width="64" height="64" rx="18" fill="#2F7D63" />
    <circle cx="32" cy="32" r="20" stroke="#FAF9F6" strokeWidth="4" strokeOpacity="0.28" />
    <path
      d="M32 12 A20 20 0 1 1 14.5 41.5"
      stroke="#FAF9F6"
      strokeWidth="4.5"
      strokeLinecap="round"
    />
    <path
      d="M26 34.5C26 28.5 31 23.5 38.5 22C38 29.5 34.5 35.5 28.5 37.5C27 38 26 36.5 26 34.5Z"
      fill="#FAF9F6"
    />
    <circle cx="43" cy="43" r="4.5" fill="#3B9AE1" stroke="#2F7D63" strokeWidth="2" />
  </svg>
);
