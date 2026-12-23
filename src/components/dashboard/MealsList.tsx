import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Coffee,
  Droplets,
  Leaf,
  Plus,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { localizeSeedText } from '../../data/mockSeed';
import type { Meal, MealType } from '../../types/database';
import { formatNumber } from '../../utils/formatters';

interface MealsListProps {
  onOpenQuickAdd: (mealType: MealType) => void;
}

const MEAL_GROUPS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const MealsList: React.FC<MealsListProps> = ({ onOpenQuickAdd }) => {
  const { todayMeals, getMealItems, deleteMeal, setCameraOpen, locale, t } = useReadyBy();
  const [expandedMealId, setExpandedMealId] = useState<string | null>(null);

  const renderVeggieDots = (score: number | null) => {
    const val = score ?? 3;
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-[#EFF7F3] px-2 py-0.5 text-[10px] font-semibold text-[#225E4A]"
        title={`${t.dashboard.veggieScore} ${val}/5`}
      >
        <Leaf className="h-3 w-3 shrink-0 text-[#2F7D63]" />
        <span className="inline-flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((dot) => (
            <span
              key={dot}
              className={`h-1.5 w-1.5 rounded-full ${
                dot <= val ? 'bg-[#2F7D63]' : 'bg-[#CFE0D8]'
              }`}
            />
          ))}
        </span>
        <span className="tabular-nums">
          {t.dashboard.veggieScore} {val}/5
        </span>
      </span>
    );
  };

  const renderMealCard = (meal: Meal) => {
    const items = getMealItems(meal.id);
    const expanded = expandedMealId === meal.id;

    return (
      <article
        key={meal.id}
        className="overflow-hidden rounded-2xl border border-[#ECEAE3] bg-white shadow-[0_4px_14px_-10px_rgba(30,36,33,0.12)]"
      >
        <div className="flex gap-3 p-3.5">
          {/* Meal Photo or Clean Icon Tile */}
          {meal.image_url ? (
            <img
              src={meal.image_url}
              alt={t.meals[meal.meal_type]}
              className="h-18 w-18 shrink-0 rounded-xl object-cover border border-[#ECEAE3]"
            />
          ) : (
            <div className="flex h-18 w-18 shrink-0 items-center justify-center rounded-xl bg-[#EAF4F0] text-[#2F7D63]">
              <Utensils className="h-6 w-6" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#1E2421]">
                  {items.length > 0
                    ? items
                        .slice(0, 2)
                        .map((i) => localizeSeedText(i.name, locale))
                        .join(' · ') + (items.length > 2 ? ` +${items.length - 2}` : '')
                    : t.meals[meal.meal_type]}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-[#5F6B66] tabular-nums">
                  <span>
                    {t.macros.shortProtein} {meal.protein_g}g
                  </span>
                  <span>
                    {t.macros.shortCarbs} {meal.carbs_g}g
                  </span>
                  <span>
                    {t.macros.shortFat} {meal.fat_g}g
                  </span>
                  <span>
                    {t.macros.shortFiber} {meal.fiber_g}g
                  </span>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-base font-bold text-[#1E2421] tabular-nums">
                  {formatNumber(meal.total_kcal, locale)}
                </div>
                <div className="text-[10px] font-semibold text-[#7C8782]">kcal</div>
              </div>
            </div>

            {/* Veggie Score + Contextual Flags */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {renderVeggieDots(meal.veggie_score)}

              {meal.high_sodium && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF5E6] px-2 py-0.5 text-[10px] font-semibold text-[#9A6518]">
                  <Droplets className="h-2.5 w-2.5" />
                  {t.flags.high_sodium}
                </span>
              )}
              {meal.has_caffeine && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EFE8] px-2 py-0.5 text-[10px] font-semibold text-[#6F5841]">
                  <Coffee className="h-2.5 w-2.5" />
                  {t.flags.has_caffeine}
                </span>
              )}
              {meal.low_veggie && (
                <span className="rounded-full bg-[#FDF5E6] px-2 py-0.5 text-[10px] font-semibold text-[#9A6518]">
                  {t.flags.low_veggie}
                </span>
              )}
              {meal.hydration_bonus_ml > 0 && (
                <span className="rounded-full bg-[#EBF5FD] px-2 py-0.5 text-[10px] font-semibold text-[#1F6DA8] tabular-nums">
                  +{formatNumber(meal.hydration_bonus_ml, locale)} ml
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Friendly 1-sentence AI Coach Note */}
        {meal.coach_note && (
          <div className="border-t border-[#F2F0E9] bg-[#FAF9F6]/75 px-3.5 py-2.5">
            <p className="flex items-start gap-1.5 text-xs leading-relaxed text-[#3F4A45]">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2F7D63]" />
              <span>{localizeSeedText(meal.coach_note, locale)}</span>
            </p>
          </div>
        )}

        {/* Expandable Item Breakdown Footer */}
        <div className="flex items-center justify-between border-t border-[#F2F0E9] px-3.5 py-2 text-[11px]">
          <button
            type="button"
            onClick={() => setExpandedMealId(expanded ? null : meal.id)}
            className="inline-flex items-center gap-1 font-semibold text-[#2F7D63] cursor-pointer"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                {t.dashboard.hideDetails}
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                {t.dashboard.viewDetails} ({t.dashboard.itemsCount(items.length)})
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => deleteMeal(meal.id)}
            aria-label={t.common.delete}
            className="inline-flex items-center gap-1 font-medium text-[#8E9893] hover:text-[#1E2421] cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
            {t.common.delete}
          </button>
        </div>

        {expanded && items.length > 0 && (
          <div className="border-t border-[#F2F0E9] bg-white px-3.5 py-2.5 space-y-1.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-xs text-[#3D4742]"
              >
                <div className="min-w-0 pr-2">
                  <span className="font-medium text-[#1E2421]">
                    {localizeSeedText(item.name, locale)}
                  </span>
                  {item.estimated_portion && (
                    <span className="ml-1.5 text-[11px] text-[#7C8782]">
                      ({localizeSeedText(item.estimated_portion, locale)})
                    </span>
                  )}
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-[#5F6B66]">
                  {formatNumber(item.kcal, locale)} kcal
                </span>
              </div>
            ))}
          </div>
        )}
      </article>
    );
  };

  return (
    <section aria-label="Today's Meal Log" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[#1E2421]">
          {t.dashboard.mealsSectionTitle}
        </h2>
        <button
          id="dashboard-quick-add-btn"
          type="button"
          onClick={() => onOpenQuickAdd('dinner')}
          className="inline-flex items-center gap-1 rounded-full bg-[#EAF4F0] px-3 py-1.5 text-xs font-semibold text-[#2F7D63] hover:bg-[#DBECE4] cursor-pointer"
        >
          {t.dashboard.quickAdd}
        </button>
      </div>

      <div className="space-y-3.5">
        {MEAL_GROUPS.map((group) => {
          const groupMeals = todayMeals.filter((m) => m.meal_type === group);
          const groupKcal = groupMeals.reduce((sum, m) => sum + m.total_kcal, 0);

          return (
            <div key={group} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wide text-[#5F6B66]">
                  {t.meals[group]}
                </span>
                {groupMeals.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold tabular-nums text-[#5F6B66]">
                      {formatNumber(groupKcal, locale)} kcal
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenQuickAdd(group)}
                      className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#2F7D63] hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {locale === 'vi' ? 'Thêm' : 'Add'}
                    </button>
                  </div>
                )}
              </div>

              {groupMeals.length > 0 ? (
                <div className="space-y-2.5">{groupMeals.map(renderMealCard)}</div>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-dashed border-[#DFDCD2] bg-white/65 px-3.5 py-3">
                  <span className="text-xs font-medium text-[#7C8782]">
                    {t.dashboard.noMealsYet}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenQuickAdd(group)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2D9] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1E2421] hover:border-[#2F7D63]/40 cursor-pointer"
                    >
                      <Plus className="h-3 w-3 text-[#2F7D63]" />
                      {locale === 'vi' ? 'Thêm nhanh' : 'Quick Add'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCameraOpen(true)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#EAF4F0] px-2.5 py-1.5 text-[11px] font-semibold text-[#2F7D63] hover:bg-[#DBECE4] cursor-pointer"
                    >
                      <Camera className="h-3 w-3" />
                      {locale === 'vi' ? 'Chụp ảnh' : 'Camera'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
