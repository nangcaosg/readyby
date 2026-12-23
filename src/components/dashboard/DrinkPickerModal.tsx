import React, { useEffect, useState } from 'react';
import { Bell, Check, Droplets, Flame, Sun, Undo2, X } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import {
  calculateDrinkHydration,
  DRINK_CATALOG,
  getDrinkSpec,
  getSmartHydrationReminderStatus,
} from '../../services/nutritionEngine';
import type { DrinkType } from '../../types/database';
import { formatNumber } from '../../utils/formatters';

interface DrinkPickerModalProps {
  open: boolean;
  initialTab: 'drink' | 'detail';
  onClose: () => void;
}

const VOLUME_PRESETS = [100, 200, 250, 350, 500];

export const DrinkPickerModal: React.FC<DrinkPickerModalProps> = ({
  open,
  initialTab,
  onClose,
}) => {
  const {
    profile,
    db,
    todaySummary,
    todayMeals,
    todayHydrationLogs,
    isHotDayToday,
    toggleHotDayToday,
    logBeverage,
    undoLastHydration,
    locale,
    t,
  } = useReadyBy();

  const [tab, setTab] = useState<'drink' | 'detail'>(initialTab);
  const [selectedDrink, setSelectedDrink] = useState<DrinkType>('tea');
  const [volumeMl, setVolumeMl] = useState<number>(250);
  const [alsoLogSnackKcal, setAlsoLogSnackKcal] = useState<boolean>(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [initialTab, open]);

  const handleSelectDrink = (drinkId: DrinkType) => {
    setSelectedDrink(drinkId);
    const spec = getDrinkSpec(drinkId);
    setAlsoLogSnackKcal(Boolean(spec.defaultLogSnackKcal));
  };

  if (!open) return null;

  const calc = calculateDrinkHydration(selectedDrink, volumeMl);
  const ratioPct = Math.round(calc.hydration_ratio * 100);
  const fmt = (n: number) => formatNumber(n, locale);

  const mealBonusMl = todayMeals.reduce((sum, m) => sum + (m.hydration_bonus_ml || 0), 0);
  const hotDayBonusMl = isHotDayToday ? 300 : 0;

  const reminder = getSmartHydrationReminderStatus({
    profile,
    todayHydrationLogs,
    waterLoggedMl: todaySummary.water_logged_ml,
    waterTargetMl: todaySummary.water_target_ml,
    remindersEnabled: db.client_meta.hydration_reminders_enabled,
    workEndMinute: db.client_meta.work_end_minute,
  });

  const reminderText =
    reminder.state === 'disabled'
      ? t.hydrationUpgrade.reminderDisabled
      : reminder.state === 'goal_reached'
        ? t.hydrationUpgrade.reminderPausedGoal
        : reminder.state === 'on_pace'
          ? t.hydrationUpgrade.reminderPausedOnPace(reminder.nextTimeLabel)
          : t.hydrationUpgrade.reminderNextNudge(reminder.nextTimeLabel);

  const handleLogDrink = () => {
    logBeverage({
      drinkType: selectedDrink,
      rawAmountMl: calc.raw_amount_ml,
      alsoLogSnackKcal: calc.kcal > 0 ? alsoLogSnackKcal : false,
    });
    onClose();
  };

  const recentLogs = [...todayHydrationLogs].reverse();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tab === 'drink' ? t.hydrationUpgrade.pickerTitle : t.hydrationUpgrade.detailTitle}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1E2421]/40 backdrop-blur-[2px] p-0 sm:p-4"
    >
      <div className="animate-fade-up flex max-h-[90dvh] w-full max-w-[440px] flex-col rounded-t-[28px] sm:rounded-[28px] bg-[#FAF9F6] shadow-2xl overflow-hidden">
        {/* Sheet Header */}
        <div className="flex items-center justify-between border-b border-[#ECEAE3] bg-white px-5 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBF5FD] text-[#3B9AE1]">
              <Droplets className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-[#1E2421]">
              {tab === 'drink' ? t.hydrationUpgrade.pickerTitle : t.hydrationUpgrade.detailTitle}
            </h2>
          </div>
          <button
            id="close-drink-picker-btn"
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF9F6] text-[#5F6B66] border border-[#ECEAE3] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switch Tabs */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E5E2D9] bg-white p-1">
            <button
              id="hydration-tab-drink"
              type="button"
              onClick={() => setTab('drink')}
              className={`rounded-xl py-2 text-xs font-bold transition-all cursor-pointer ${
                tab === 'drink'
                  ? 'bg-[#3B9AE1] text-white shadow-2xs'
                  : 'text-[#5F6B66] hover:text-[#1E2421]'
              }`}
            >
              {t.hydrationUpgrade.tabOtherDrink}
            </button>
            <button
              id="hydration-tab-detail"
              type="button"
              onClick={() => setTab('detail')}
              className={`rounded-xl py-2 text-xs font-bold transition-all cursor-pointer ${
                tab === 'detail'
                  ? 'bg-[#3B9AE1] text-white shadow-2xs'
                  : 'text-[#5F6B66] hover:text-[#1E2421]'
              }`}
            >
              {t.hydrationUpgrade.tabTodayDetail}
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {tab === 'drink' ? (
            <>
              {/* 6 Multi-Beverage Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                {DRINK_CATALOG.map((drink) => {
                  const active = selectedDrink === drink.id;
                  const kcalHint =
                    drink.fixedKcal !== undefined
                      ? `~${drink.fixedKcal} kcal`
                      : drink.kcalPer100ml === 0
                        ? '0 kcal'
                        : `~${drink.kcalPer100ml} kcal/100ml`;

                  return (
                    <button
                      key={drink.id}
                      id={`drink-option-${drink.id}`}
                      type="button"
                      onClick={() => handleSelectDrink(drink.id)}
                      className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#3B9AE1] bg-[#EBF5FD]/75 shadow-xs'
                          : 'border-[#ECEAE3] bg-white hover:border-[#C5DCEF]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-lg leading-none">{drink.emoji}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                            drink.ratio >= 1.0
                              ? 'bg-[#EAF4F0] text-[#225E4A]'
                              : drink.ratio <= 0.75
                                ? 'bg-[#FDF5E6] text-[#9A6518]'
                                : 'bg-[#EBF5FD] text-[#1D6FA8]'
                          }`}
                        >
                          {Math.round(drink.ratio * 100)}%
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs font-bold text-[#1E2421] leading-snug">
                        {t.hydrationUpgrade.drinks[drink.id]}
                      </div>
                      <div className="mt-0.5 text-[10px] font-medium text-[#5F6B66]">
                        {kcalHint}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Volume Picker */}
              <div className="rounded-2xl border border-[#ECEAE3] bg-white p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1E2421]">
                    {t.hydrationUpgrade.volumeLabel}
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      id="drink-volume-input"
                      type="number"
                      min={50}
                      max={1500}
                      step={50}
                      value={volumeMl}
                      onChange={(e) => setVolumeMl(Math.max(10, Number(e.target.value) || 0))}
                      className="w-20 rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-2.5 py-1 text-right text-sm font-bold tabular-nums text-[#1E2421] focus:border-[#3B9AE1] focus:bg-white focus:outline-none"
                    />
                    <span className="text-xs font-semibold text-[#5F6B66]">ml</span>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {VOLUME_PRESETS.map((vol) => (
                    <button
                      key={vol}
                      type="button"
                      onClick={() => setVolumeMl(vol)}
                      className={`rounded-xl py-1.5 text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                        volumeMl === vol
                          ? 'bg-[#3B9AE1] text-white'
                          : 'bg-[#FAF9F6] text-[#5F6B66] border border-[#ECEAE3] hover:bg-white'
                      }`}
                    >
                      {vol}
                    </button>
                  ))}
                </div>

                {/* Live Effective Hydration Formula */}
                <div
                  id="drink-effective-preview"
                  className="flex items-center justify-between rounded-xl bg-[#EBF5FD] px-3 py-2 text-xs font-bold text-[#1D6FA8] tabular-nums"
                >
                  <span>
                    {t.hydrationUpgrade.effectivePreview(
                      calc.raw_amount_ml,
                      ratioPct,
                      calc.effective_hydration_ml
                    )}
                  </span>
                </div>
              </div>

              {/* Optional Caloric Drink -> Snack Toggle */}
              {calc.kcal > 0 && (
                <button
                  id="drink-log-snack-toggle"
                  type="button"
                  onClick={() => setAlsoLogSnackKcal((v) => !v)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                    alsoLogSnackKcal
                      ? 'border-[#E5A13B]/45 bg-[#FDF5E6]/85'
                      : 'border-[#ECEAE3] bg-white'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <Flame
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        alsoLogSnackKcal ? 'text-[#C98220]' : 'text-[#7C8782]'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-bold text-[#1E2421]">
                        {t.hydrationUpgrade.alsoLogSnackLabel(calc.kcal)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#5F6B66]">
                        {t.hydrationUpgrade.alsoLogSnackSub}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      alsoLogSnackKcal ? 'bg-[#E5A13B]' : 'bg-[#D6D2C7]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                        alsoLogSnackKcal ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </button>
              )}
            </>
          ) : (
            <>
              {/* 1-Tap Hot Day (+300 ml) Toggle */}
              <button
                id="hot-day-toggle-btn"
                type="button"
                onClick={toggleHotDayToday}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  isHotDayToday
                    ? 'border-[#E5A13B]/45 bg-[#FDF5E6]'
                    : 'border-[#ECEAE3] bg-white hover:border-[#E5A13B]/35'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isHotDayToday
                        ? 'bg-[#E5A13B] text-white'
                        : 'bg-[#FDF5E6] text-[#C98220]'
                    }`}
                  >
                    <Sun className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#1E2421]">
                      {t.hydrationUpgrade.hotDayTitle}
                    </div>
                    <div className="mt-0.5 text-xs text-[#5F6B66]">
                      {t.hydrationUpgrade.hotDayDesc}
                    </div>
                  </div>
                </div>
                <div
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    isHotDayToday ? 'bg-[#E5A13B]' : 'bg-[#D6D2C7]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                      isHotDayToday ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>

              {/* Dynamic Goal Breakdown */}
              <div className="rounded-2xl border border-[#ECEAE3] bg-white p-4 space-y-2.5">
                <div className="text-xs font-bold text-[#1E2421]">
                  {t.hydrationUpgrade.goalBreakdownTitle}
                </div>
                <div className="space-y-1.5 text-xs tabular-nums">
                  <div className="flex items-center justify-between text-[#5F6B66]">
                    <span>{t.hydrationUpgrade.baseGoalLabel}</span>
                    <span className="font-semibold text-[#1E2421]">
                      {fmt(profile.base_water_ml)} ml
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#5F6B66]">
                    <span>{t.hydrationUpgrade.mealBonusLabel}</span>
                    <span className="font-semibold text-[#237BC0]">
                      +{fmt(mealBonusMl)} ml
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#5F6B66]">
                    <span>{t.hydrationUpgrade.hotDayBonusLabel}</span>
                    <span
                      className={`font-semibold ${
                        hotDayBonusMl > 0 ? 'text-[#B7791F]' : 'text-[#8E9893]'
                      }`}
                    >
                      +{fmt(hotDayBonusMl)} ml
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#F0EFE9] pt-2 text-sm font-bold text-[#1E2421]">
                    <span>{t.dashboard.targetWeight}</span>
                    <span className="text-[#3B9AE1]">{fmt(todaySummary.water_target_ml)} ml</span>
                  </div>
                </div>
              </div>

              {/* Smart Non-Spam Reminder Status Banner */}
              <div
                className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-xs font-semibold ${
                  reminder.state === 'on_pace' || reminder.state === 'goal_reached'
                    ? 'border-[#2F7D63]/20 bg-[#EAF4F0] text-[#225E4A]'
                    : 'border-[#3B9AE1]/20 bg-[#EBF5FD] text-[#1D6FA8]'
                }`}
              >
                <Bell className="h-4 w-4 shrink-0" />
                <span>{reminderText}</span>
              </div>

              {/* Today's Logged Drinks History */}
              <div className="rounded-2xl border border-[#ECEAE3] bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1E2421]">
                    {t.hydrationUpgrade.todayDrinksTitle} ({recentLogs.length})
                  </span>
                  {recentLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={undoLastHydration}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5F6B66] hover:text-[#1E2421] cursor-pointer"
                    >
                      <Undo2 className="h-3 w-3" />
                      {t.dashboard.undoWater}
                    </button>
                  )}
                </div>

                {recentLogs.length === 0 ? (
                  <p className="text-xs text-[#7C8782]">{t.hydrationUpgrade.noDrinksToday}</p>
                ) : (
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {recentLogs.map((entry) => {
                      const dType = entry.drink_type ?? 'water';
                      const spec = getDrinkSpec(dType);
                      const ratio = entry.hydration_ratio ?? 1.0;
                      const raw = entry.raw_amount_ml ?? entry.amount_ml;
                      const timeStr = new Intl.DateTimeFormat(
                        locale === 'vi' ? 'vi-VN' : 'en-US',
                        { hour: '2-digit', minute: '2-digit', hour12: false }
                      ).format(new Date(entry.created_at));
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between rounded-xl bg-[#FAF9F6] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span>{spec.emoji}</span>
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-[#1E2421]">
                                {t.hydrationUpgrade.drinks[dType]}
                              </div>
                              <div className="text-[10px] text-[#7C8782] tabular-nums">
                                {raw} ml × {Math.round(ratio * 100)}% · {timeStr}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 font-bold text-[#237BC0] tabular-nums">
                            +{entry.amount_ml} ml
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {tab === 'drink' && (
          <div className="border-t border-[#ECEAE3] bg-white px-5 py-3.5">
            <button
              id="confirm-log-drink-btn"
              type="button"
              onClick={handleLogDrink}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#3B9AE1] py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#2B88CE] cursor-pointer"
            >
              <Check className="h-4 w-4" />
              {t.hydrationUpgrade.logDrinkBtn(calc.effective_hydration_ml)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
