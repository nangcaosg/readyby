import React from 'react';
import { Sparkles } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { localizeSeedText } from '../../data/mockSeed';

export const SmartRebalanceStrip: React.FC = () => {
  const { todaySummary, locale, t } = useReadyBy();
  if (!todaySummary.rebalance_note) return null;

  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-2xl border border-[#E5A13B]/30 bg-[#FDF5E6] px-4 py-3.5 shadow-2xs"
    >
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#E5A13B]/20 text-[#9A6518]">
        <Sparkles className="h-4 w-4" />
      </div>
      <div>
        <div className="text-xs font-bold text-[#8A5A12]">
          {t.dashboard.smartRebalanceTitle}
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-[#6E4E1E]">
          {localizeSeedText(todaySummary.rebalance_note, locale)}
        </p>
      </div>
    </div>
  );
};
