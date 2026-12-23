import React, { useMemo } from 'react';
import { Droplets, Leaf, Plus, Sparkles } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import {
  getContextualFoodSuggestions,
  type SuggestionReasonKey,
} from '../../services/nutritionEngine';

const REASON_STYLES: Record<SuggestionReasonKey, string> = {
  fiber: 'bg-[#EAF4F0] text-[#225E4A]',
  protein: 'bg-[#F0F4F8] text-[#275A7B]',
  hydrating: 'bg-[#EBF5FD] text-[#1D6FA8]',
  light: 'bg-[#FDF5E6] text-[#9A6518]',
  balanced: 'bg-[#EAF4F0] text-[#225E4A]',
};

export const SmartSuggestionsCard: React.FC = () => {
  const {
    todaySummary,
    activeGoal,
    todayMeals,
    locale,
    t,
    quickAddSuggestedFood,
    addHydration,
  } = useReadyBy();

  const suggestions = useMemo(
    () =>
      getContextualFoodSuggestions({
        todaySummary,
        activeGoal,
        todayMeals,
        locale,
      }),
    [activeGoal, locale, todayMeals, todaySummary]
  );

  if (suggestions.items.length === 0) return null;

  return (
    <section
      id="smart-suggestions-card"
      aria-label={t.smartSuggestions.title}
      className="rounded-[24px] border border-[#2F7D63]/16 bg-gradient-to-br from-white via-white to-[#F5FAF7] p-4 shadow-[0_6px_20px_-12px_rgba(30,36,33,0.10)] space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E2421]">
            <Sparkles className="h-4 w-4 text-[#2F7D63]" />
            <span>{t.smartSuggestions.title}</span>
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#5F6B66]">
            {suggestions.tightBudget
              ? t.smartSuggestions.subtitleTight
              : t.smartSuggestions.subtitleDefault}
          </p>
        </div>
      </div>

      {/* Extra Water Nudge when sodium or caffeine was flagged */}
      {suggestions.needsHydrationNudge && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#3B9AE1]/20 bg-[#EBF5FD]/75 px-3 py-2">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#1D6FA8]">
            <Droplets className="h-3.5 w-3.5 shrink-0 text-[#3B9AE1]" />
            <span>{t.smartSuggestions.hydrationNudge}</span>
          </div>
          <button
            type="button"
            onClick={() => addHydration(250)}
            className="shrink-0 whitespace-nowrap rounded-xl bg-[#3B9AE1] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#2B88CE] cursor-pointer"
          >
            +250 ml
          </button>
        </div>
      )}

      {/* 2-3 Everyday Contextual Food Recommendations */}
      <div className="space-y-2">
        {suggestions.items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#ECEAE3] bg-white px-3 py-2.5 transition-colors hover:border-[#2F7D63]/35"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[#1E2421] leading-snug">
                  {item.name}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${REASON_STYLES[item.reasonKey]}`}
                >
                  {t.smartSuggestions.reasons[item.reasonKey]}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-[#5F6B66] tabular-nums">
                <span>{item.portion}</span>
                <span>·</span>
                <strong className="text-[#1E2421]">{item.kcal} kcal</strong>
                {item.protein_g >= 5 && <span>· P {item.protein_g}g</span>}
                {item.fiber_g >= 2 && (
                  <span className="inline-flex items-center gap-0.5 text-[#2F7D63]">
                    · <Leaf className="h-2.5 w-2.5" /> {item.fiber_g}g
                  </span>
                )}
              </div>
            </div>

            <button
              id={`smart-suggest-add-${item.id}`}
              type="button"
              onClick={() => quickAddSuggestedFood(item)}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-[#EAF4F0] px-2.5 py-2 text-[11px] font-bold text-[#225E4A] transition-all hover:bg-[#2F7D63] hover:text-white active:scale-95 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              {locale === 'vi' ? 'Thêm' : 'Add'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};
