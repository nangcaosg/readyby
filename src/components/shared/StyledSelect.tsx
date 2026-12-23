import React from 'react';
import { ChevronDown } from 'lucide-react';

interface StyledSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

export const StyledSelect: React.FC<StyledSelectProps> = ({
  wrapperClassName = '',
  className = '',
  children,
  ...props
}) => {
  return (
    <div className={`relative ${wrapperClassName}`}>
      <select
        {...props}
        className={`w-full appearance-none rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] pl-3 pr-8 py-2 text-xs font-semibold text-[#1E2421] transition-colors focus:border-[#2F7D63] focus:bg-white focus:outline-none cursor-pointer ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F6B66]"
      />
    </div>
  );
};
