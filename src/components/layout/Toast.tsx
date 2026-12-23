import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';

export const Toast: React.FC = () => {
  const { toastMessage } = useReadyBy();
  if (!toastMessage) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
      <div
        role="status"
        aria-live="polite"
        className="animate-soft-pop flex max-w-[380px] items-center gap-2.5 rounded-2xl bg-[#1E2421] px-4 py-3 text-sm font-medium text-[#FAF9F6] shadow-lg shadow-[#1E2421]/15"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5FD0A5]" />
        <span>{toastMessage}</span>
      </div>
    </div>
  );
};
