import React, { useState } from 'react';
import { Bell, Check, CupSoda, Droplets, Plus, SlidersHorizontal, Sun, Undo2 } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { getSmartHydrationReminderStatus } from '../../services/nutritionEngine';
import { DrinkPickerModal } from './DrinkPickerModal';
import { GrowingLeafSvg } from './GrowingLeafSvg';

export const SmartHydrationCard: React.FC = () => {
  const {
    profile,
    db,
    todaySummary,
    todayMeals,
    todayHydrationLogs,
    hydrationPresetsMl,
    isHotDayToday,
    addHydration,
    undoLastHydration,
    locale,
    t,
  } = useReadyBy();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<'drink' | 'detail'>('drink');

  const logged = todaySummary.water_logged_ml;
  const target = Math.max(500, todaySummary.water_target_ml);
  const mealBonusMl = todayMeals.reduce((sum, m) => sum + (m.hydration_bonus_ml || 0), 0);
  const pct = Math.min(100, Math.round((logged / target) * 100));
  const completed = logged >= target;

  // Determine contextual reason for meal-linked hydration bonus
  const hasSalty = todayMeals.some((m) => m.high_sodium);
  const hasCaffeine = todayMeals.some((m) => m.has_caffeine);
  const hasAlcohol = todayMeals.some((m) => m.has_alcohol);

  const bonusReason = hasAlcohol
    ? t.dashboard.hydrationReasonAlcohol
    : hasSalty && hasCaffeine
      ? t.dashboard.hydrationReasonBoth
      : hasSalty
        ? t.dashboard.hydrationReasonSalty
        : t.dashboard.hydrationReasonCaffeine;

  const leafStatus =
    pct <= 30
      ? t.hydrationUpgrade.leafStatusLow
      : pct <= 75
        ? t.hydrationUpgrade.leafStatusMid
        : t.hydrationUpgrade.leafStatusFull;

  const reminder = getSmartHydrationReminderStatus({
    profile,
    todayHydrationLogs,
    waterLoggedMl: logged,
    waterTargetMl: target,
    remindersEnabled: db.client_meta.hydration_reminders_enabled,
    workEndMinute: db.client_meta.work_end_minute,
  });

  const reminderPillText =
    reminder.state === 'disabled'
      ? t.hydrationUpgrade.reminderDisabled
      : reminder.state === 'goal_reached'
        ? t.hydrationUpgrade.reminderPausedGoal
        : reminder.state === 'on_pace'
          ? t.hydrationUpgrade.reminderPausedOnPace(reminder.nextTimeLabel)
          : t.hydrationUpgrade.reminderNextNudge(reminder.nextTimeLabel);

  const fmt = (n: number) => n.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US');

  const openSheet = (tab: 'drink' | 'detail') => {
    setSheetTab(tab);
    setSheetOpen(true);
  };

  return (
    <>
      <section
        id="smart-hydration-card"
        aria-label="Smart Hydration"
        className="rounded-[24px] border border-[#3B9AE1]/22 bg-gradient-to-br from-white via-white to-[#F0F8FE] p-4 shadow-[0_6px_20px_-12px_rgba(59,154,225,0.18)] space-y-3"
      >
        {/* Top Row: Growing Leaf SVG + Compact Progress + Details trigger */}
        <div className="flex items-center gap-3">
          <GrowingLeafSvg percent={pct} />

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#237BC0]">
                <Droplets className="h-3.5 w-3.5 text-[#3B9AE1]" />
                <span>{t.dashboard.smartHydration}</span>
              </div>
              <button
                id="hydration-details-btn"
                type="button"
                onClick={() => openSheet('detail')}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#DCEBF7] bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#237BC0] hover:bg-[#EBF5FD] cursor-pointer"
              >
                <SlidersHorizontal className="h-2.5 w-2.5" />
                {t.hydrationUpgrade.detailsBtn}
              </button>
            </div>

            <div className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-xl font-bold text-[#1E2421]">{fmt(logged)}</span>
              <span className="text-xs font-semibold text-[#5F6B66]">/ {fmt(target)} ml</span>
              <span
                className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  pct >= 76
                    ? 'bg-[#EAF4F0] text-[#225E4A]'
                    : 'bg-[#EBF5FD] text-[#1D6FA8]'
                }`}
              >
                {pct}%
              </span>
            </div>

            <div className="mt-0.5 truncate text-[11px] font-medium text-[#5F6B66]">
              {leafStatus}
            </div>
          </div>
        </div>

        {/* Water Fill Bar */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E3F1FC]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#3B9AE1] to-[#56B8D9] transition-all duration-500"
            style={{ width: `${Math.max(logged > 0 ? 4 : 0, pct)}%` }}
          />
        </div>

        {/* Dynamic Goal Bonus Pills + Smart Non-Spam Reminder Status */}
        <div className="flex flex-wrap items-center gap-1.5">
          {completed && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#225E4A]">
              <Check className="h-3 w-3" />
              {t.dashboard.hydrationDone}
            </span>
          )}

          {mealBonusMl > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF5FD] px-2.5 py-0.5 text-[10px] font-semibold text-[#1F6DA8]">
              <Droplets className="h-2.5 w-2.5" />
              {t.dashboard.hydrationBonusPrefix(mealBonusMl, bonusReason)}
            </span>
          )}

          {isHotDayToday && (
            <button
              type="button"
              onClick={() => openSheet('detail')}
              className="inline-flex items-center gap-1 rounded-full bg-[#FDF5E6] px-2.5 py-0.5 text-[10px] font-semibold text-[#9A6518] cursor-pointer"
            >
              <Sun className="h-2.5 w-2.5 text-[#E5A13B]" />
              {t.hydrationUpgrade.hotDayPill}
            </button>
          )}

          <span
            id="hydration-smart-reminder-pill"
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
              reminder.state === 'on_pace' || reminder.state === 'goal_reached'
                ? 'bg-[#EAF4F0] text-[#225E4A]'
                : reminder.state === 'disabled'
                  ? 'bg-[#F2F0E9] text-[#7C8782]'
                  : 'bg-white border border-[#DCEBF7] text-[#3F5D73]'
            }`}
          >
            <Bell className="h-2.5 w-2.5 shrink-0" />
            <span>{reminderPillText}</span>
          </span>
        </div>

        {/* 3 Custom Container Quick-Tap Presets */}
        <div className="grid grid-cols-3 gap-2">
          {hydrationPresetsMl.map((ml, idx) => {
            const isPrimary = idx === 1;
            const btnId =
              idx === 1 ? 'hydration-add-250-btn' : `hydration-preset-${idx}-btn`;
            return (
              <button
                key={`${idx}-${ml}`}
                id={btnId}
                type="button"
                onClick={() => addHydration(ml)}
                className={`flex flex-col items-center justify-center rounded-2xl py-2 px-2 transition-all active:scale-95 cursor-pointer ${
                  isPrimary
                    ? 'bg-[#3B9AE1] text-white shadow-[0_6px_16px_-6px_rgba(59,154,225,0.65)] hover:bg-[#2B88CE]'
                    : 'border border-[#DCEBF7] bg-white text-[#1E2421] hover:bg-[#EBF5FD]'
                }`}
              >
                <span className="inline-flex items-center gap-0.5 text-xs font-bold tabular-nums">
                  <Plus className="h-3 w-3 stroke-[2.5]" />
                  {ml} ml
                </span>
                <span
                  className={`text-[10px] font-medium ${
                    isPrimary ? 'text-white/90' : 'text-[#5F6B66]'
                  }`}
                >
                  {t.hydrationUpgrade.presetLabels[idx]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Secondary Row: + Other Drink Picker & 1-Tap Undo */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            id="hydration-other-drink-btn"
            type="button"
            onClick={() => openSheet('drink')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2F7D63]/25 bg-[#EAF4F0]/65 px-3 py-1.5 text-[11px] font-bold text-[#225E4A] transition-colors hover:bg-[#EAF4F0] cursor-pointer"
          >
            <CupSoda className="h-3.5 w-3.5 text-[#2F7D63]" />
            {t.hydrationUpgrade.otherDrinkBtn}
          </button>

          {todayHydrationLogs.length > 0 && (
            <button
              id="hydration-undo-btn"
              type="button"
              onClick={undoLastHydration}
              aria-label={t.dashboard.undoWater}
              className="inline-flex items-center gap-1 rounded-xl border border-[#ECEAE3] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#5F6B66] hover:bg-[#F3F1EA] cursor-pointer"
            >
              <Undo2 className="h-3 w-3" />
              {t.dashboard.undoWater}
            </button>
          )}
        </div>
      </section>

      <DrinkPickerModal
        open={sheetOpen}
        initialTab={sheetTab}
        onClose={() => setSheetOpen(false)}
      />
    </>
  );
};
