import React from 'react';
import { useReadyBy } from '../../context/ReadyByContext';
import type { BiologicalSex } from '../../types/database';

interface BiologicalSexSelectorProps {
  value: BiologicalSex;
  onChange: (next: BiologicalSex) => void;
  idPrefix?: string;
}

const SEX_OPTIONS: BiologicalSex[] = ['female', 'male', 'unspecified'];

export const BiologicalSexSelector: React.FC<BiologicalSexSelectorProps> = ({
  value,
  onChange,
  idPrefix = 'bio-sex',
}) => {
  const { t } = useReadyBy();

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-[#5F6B66]">
        {t.biologicalSex.label}
      </label>

      <div
        role="radiogroup"
        aria-label={t.biologicalSex.label}
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#E5E2D9] bg-[#FAF9F6] p-1"
      >
        {SEX_OPTIONS.map((opt) => {
          const active = value === opt;
          return (
            <button
              key={opt}
              id={`${idPrefix}-${opt}`}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={t.biologicalSex.fullOptions[opt]}
              title={t.biologicalSex.fullOptions[opt]}
              onClick={() => onChange(opt)}
              className={`rounded-xl px-2 py-2 text-center text-xs font-semibold leading-tight transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#2F7D63] text-white shadow-2xs'
                  : 'text-[#5F6B66] hover:bg-white hover:text-[#1E2421]'
              }`}
            >
              {t.biologicalSex.options[opt]}
            </button>
          );
        })}
      </div>

      <p className="text-[11px] leading-relaxed text-[#7C8782]">
        {t.biologicalSex.helper}
      </p>
    </div>
  );
};
