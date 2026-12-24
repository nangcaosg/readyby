import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  Download,
  Flame,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { localizeSeedText } from '../../data/mockSeed';
import { CALIBRATION_OBJECTS } from '../../i18n/translations';
import {
  calculateBmi,
  calculateRecommendedTargets,
  deriveMacrosForKcal,
  getBmiCategory,
  getLatestMorningWeight,
  SAFE_WEIGHT_LOSS_KCAL_FLOOR,
} from '../../services/nutritionEngine';
import type { ActivityLevel, GoalType } from '../../types/database';
import { formatDisplayDate, formatNumber } from '../../utils/formatters';
import { navigateTo } from '../../utils/router';
import { BiologicalSexSelector } from '../shared/BiologicalSexSelector';
import { ClosedFistIcon } from '../shared/ClosedFistIcon';
import { StyledSelect } from '../shared/StyledSelect';
import { CloudSyncCard } from './CloudSyncCard';

const GOAL_TYPES: GoalType[] = ['weight_loss', 'more_veggies', 'high_protein', 'low_sodium'];

export const ProfileScreen: React.FC = () => {
  const {
    profile,
    activeGoal,
    weightLogs,
    db,
    locale,
    t,
    cloudSync,
    updateProfile,
    updateGoal,
    upsertCurrentWeight,
    isHotDayToday,
    toggleHotDayToday,
    hydrationPresetsMl,
    updateHydrationPresets,
    setHydrationRemindersEnabled,
    setWorkEndMinute,
    setRecalibrateModalOpen,
    setShowOnboarding,
    exportUserData,
    resetDemo,
    showToast,
  } = useReadyBy();

  const [editingGoal, setEditingGoal] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [title, setTitle] = useState(localizeSeedText(activeGoal.title, locale));
  const [goalType, setGoalType] = useState<GoalType>(activeGoal.goal_type);
  const [targetDate, setTargetDate] = useState(activeGoal.target_date);
  const [startWeight, setStartWeight] = useState(String(activeGoal.start_weight_kg ?? 47.5));
  const [targetWeight, setTargetWeight] = useState(String(activeGoal.target_weight_kg ?? 45.0));
  const [dailyKcal, setDailyKcal] = useState(String(activeGoal.daily_kcal_target));

  const currentWeightKg = useMemo(
    () => getLatestMorningWeight(weightLogs, activeGoal.start_weight_kg ?? 47.5),
    [activeGoal.start_weight_kg, weightLogs]
  );

  // Editable Body Metrics local input strings synced cleanly with persisted store
  const [heightInput, setHeightInput] = useState(String(profile.height_cm ?? 158));
  const [weightInput, setWeightInput] = useState(currentWeightKg.toFixed(1));
  const [birthYearInput, setBirthYearInput] = useState(
    profile.birth_year ? String(profile.birth_year) : ''
  );

  useEffect(() => {
    const nextH = String(profile.height_cm ?? 158);
    setHeightInput((prev) => (Number(prev) === (profile.height_cm ?? 158) ? prev : nextH));
  }, [profile.height_cm]);

  useEffect(() => {
    setWeightInput((prev) =>
      Math.abs(Number(prev) - currentWeightKg) < 0.05 ? prev : currentWeightKg.toFixed(1)
    );
  }, [currentWeightKg]);

  useEffect(() => {
    const nextY = profile.birth_year ? String(profile.birth_year) : '';
    setBirthYearInput((prev) => (prev === nextY ? prev : nextY));
  }, [profile.birth_year]);

  const currentYear = new Date().getFullYear();
  const parsedHeightInput = parseFloat(heightInput);
  const isHeightInputValid =
    Number.isFinite(parsedHeightInput) && parsedHeightInput >= 100 && parsedHeightInput <= 230;
  const effectiveHeightCm = profile.height_cm ?? 158;
  const targetWeightForBmi = activeGoal.target_weight_kg ?? currentWeightKg;
  const currentBmi = calculateBmi(currentWeightKg, effectiveHeightCm);
  const targetBmi = calculateBmi(targetWeightForBmi, effectiveHeightCm);
  const currentBmiCategory = getBmiCategory(currentBmi);

  const suggestedEnergy = useMemo(
    () =>
      calculateRecommendedTargets({
        height_cm: effectiveHeightCm,
        weight_kg: currentWeightKg,
        birth_year: profile.birth_year,
        biological_sex: profile.biological_sex,
        activity_level: profile.activity_level,
        goal_type: editingGoal ? goalType : activeGoal.goal_type,
        target_weight_kg: editingGoal
          ? parseFloat(targetWeight) || activeGoal.target_weight_kg
          : activeGoal.target_weight_kg,
        target_date: editingGoal ? targetDate : activeGoal.target_date,
      }),
    [
      activeGoal.goal_type,
      activeGoal.target_date,
      activeGoal.target_weight_kg,
      currentWeightKg,
      editingGoal,
      effectiveHeightCm,
      goalType,
      profile.activity_level,
      profile.biological_sex,
      profile.birth_year,
      targetDate,
      targetWeight,
    ]
  );

  const openGoalEditor = () => {
    setTitle(localizeSeedText(activeGoal.title, locale));
    setGoalType(activeGoal.goal_type);
    setTargetDate(activeGoal.target_date);
    setStartWeight(String(activeGoal.start_weight_kg ?? 47.5));
    setTargetWeight(String(activeGoal.target_weight_kg ?? 45.0));
    setDailyKcal(String(activeGoal.daily_kcal_target));
    setEditingGoal(true);
  };

  const applySuggestedTarget = () => {
    const macros = deriveMacrosForKcal(
      suggestedEnergy.daily_kcal_target,
      activeGoal.goal_type
    );
    updateGoal({
      daily_kcal_target: suggestedEnergy.daily_kcal_target,
      ...macros,
    });
    setDailyKcal(String(suggestedEnergy.daily_kcal_target));
    showToast(t.common.savedToast);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const kcalNum = Math.max(
      SAFE_WEIGHT_LOSS_KCAL_FLOOR,
      Math.min(3500, parseInt(dailyKcal, 10) || suggestedEnergy.daily_kcal_target)
    );
    const startNum = parseFloat(startWeight) || 47.5;
    const targetNum = parseFloat(targetWeight) || 45.0;
    const macros = deriveMacrosForKcal(kcalNum, goalType);

    updateGoal({
      title: title.trim() || activeGoal.title,
      goal_type: goalType,
      target_date: targetDate,
      start_weight_kg: startNum,
      target_weight_kg: targetNum,
      daily_kcal_target: kcalNum,
      ...macros,
    });
    setEditingGoal(false);
    showToast(t.common.savedToast);
  };

  const formattedGoalDate = formatDisplayDate(activeGoal.target_date, locale);
  const formattedCalDate = profile.calibrated_at
    ? formatDisplayDate(profile.calibrated_at, locale)
    : null;

  const parsedEditingKcal = Math.max(
    SAFE_WEIGHT_LOSS_KCAL_FLOOR,
    Math.min(3200, parseInt(dailyKcal, 10) || activeGoal.daily_kcal_target)
  );

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight text-[#1E2421]">
          {t.profile.title}
        </h1>
        <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#225E4A]">
          {profile.display_name || 'Minh Anh'}
        </span>
      </div>

      {/* 1. Active Event Countdown Goal Card */}
      <section className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421] min-w-0">
            <Target className="h-4 w-4 shrink-0 text-[#2F7D63]" />
            <span className="truncate">{t.profile.countdownCardTitle}</span>
          </div>
          {!editingGoal && (
            <button
              id="profile-edit-goal-btn"
              type="button"
              onClick={openGoalEditor}
              className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#2F7D63] hover:underline cursor-pointer"
            >
              {t.common.edit}
            </button>
          )}
        </div>

        {!editingGoal ? (
          <div className="space-y-2.5">
            <div className="rounded-2xl bg-[#FAF9F6] p-3.5 border border-[#F0EFE9]">
              <div className="text-base font-bold text-[#1E2421]">
                {localizeSeedText(activeGoal.title, locale)}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5F6B66] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#2F7D63]" />
                  {formattedGoalDate}
                </span>
                <span>
                  {activeGoal.start_weight_kg?.toFixed(1)} kg →{' '}
                  <strong className="text-[#2F7D63]">
                    {activeGoal.target_weight_kg?.toFixed(1)} kg
                  </strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-[#F0EFE9] bg-[#FAF9F6] p-3">
                <div className="text-[11px] text-[#5F6B66]">{t.profile.dailyTarget}</div>
                <div className="mt-0.5 text-base font-bold text-[#1E2421] tabular-nums">
                  {formatNumber(activeGoal.daily_kcal_target, locale)} kcal
                </div>
              </div>
              <div className="rounded-xl border border-[#F0EFE9] bg-[#FAF9F6] p-3">
                <div className="text-[11px] text-[#5F6B66]">{t.profile.macroTargets}</div>
                <div className="mt-0.5 text-xs font-bold text-[#1E2421] tabular-nums">
                  {activeGoal.daily_protein_g} · {activeGoal.daily_carbs_g} ·{' '}
                  {activeGoal.daily_fat_g} · {activeGoal.daily_fiber_g}g
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveGoal} className="space-y-3">
            <div>
              <label className="text-[11px] font-semibold text-[#5F6B66]">
                {t.onboarding.eventTitleLabel}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-3 py-2 text-sm font-semibold text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#5F6B66]">
                {t.onboarding.goalTypeLabel}
              </label>
              <StyledSelect
                value={goalType}
                onChange={(e) => setGoalType(e.target.value as GoalType)}
                wrapperClassName="mt-1"
              >
                {GOAL_TYPES.map((g) => (
                  <option key={g} value={g}>
                    {t.goals[g]}
                  </option>
                ))}
              </StyledSelect>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#5F6B66]">
                {t.onboarding.targetDateLabel}
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-[#5F6B66]">
                  {locale === 'vi' ? 'Bắt đầu (kg)' : 'Start (kg)'}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={startWeight}
                  onChange={(e) => setStartWeight(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-2.5 py-2 text-sm font-semibold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5F6B66]">
                  {locale === 'vi' ? 'Đích (kg)' : 'Target (kg)'}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-2.5 py-2 text-sm font-semibold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Manual Daily Calorie Target Slider + Input */}
            <div className="rounded-2xl border border-[#2F7D63]/20 bg-[#EAF4F0]/55 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-[#225E4A]">
                  {t.biologicalSex.fineTuneLabel}
                </label>
                <input
                  id="profile-kcal-input"
                  type="number"
                  min={SAFE_WEIGHT_LOSS_KCAL_FLOOR}
                  max={3500}
                  step={10}
                  value={dailyKcal}
                  onChange={(e) => setDailyKcal(e.target.value)}
                  className="w-22 rounded-xl border border-[#2F7D63]/30 bg-white px-2.5 py-1 text-right text-sm font-bold tabular-nums text-[#1E2421]"
                />
              </div>
              <div>
                <input
                  id="profile-kcal-slider"
                  type="range"
                  min={SAFE_WEIGHT_LOSS_KCAL_FLOOR}
                  max={3000}
                  step={10}
                  value={Math.min(3000, parsedEditingKcal)}
                  onChange={(e) => setDailyKcal(e.target.value)}
                  className="readyby-slider w-full"
                />
                <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-[#5F6B66] tabular-nums">
                  <span>{formatNumber(SAFE_WEIGHT_LOSS_KCAL_FLOOR, locale)} kcal</span>
                  <span>{formatNumber(3000, locale)} kcal</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                <span className="font-semibold text-[#3E6356] tabular-nums">
                  {t.biologicalSex.bmrTdeeLine(suggestedEnergy.bmr, suggestedEnergy.tdee)}
                </span>
                <button
                  type="button"
                  onClick={() => setDailyKcal(String(suggestedEnergy.daily_kcal_target))}
                  className="font-bold text-[#2F7D63] hover:underline cursor-pointer"
                >
                  {t.biologicalSex.useSuggestedBtn(suggestedEnergy.daily_kcal_target)}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingGoal(false)}
                className="flex-1 rounded-xl border border-[#E5E2D9] py-2.5 text-xs font-semibold text-[#5F6B66] cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                id="profile-save-goal-btn"
                type="submit"
                className="flex-1 rounded-xl bg-[#2F7D63] py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                {t.profile.saveGoalBtn}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 2. Editable Body Metrics & Live BMI / BMR / TDEE Card */}
      <section
        id="profile-body-metrics-card"
        aria-label={locale === 'vi' ? 'Thông tin cơ thể & Chỉ số BMI' : 'Body Metrics & BMI'}
        className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-2xs space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421] min-w-0">
            <Activity className="h-4 w-4 shrink-0 text-[#2F7D63]" />
            <span className="truncate">
              {locale === 'vi' ? 'Thông tin cơ thể & Chỉ số BMI' : 'Body Metrics & BMI'}
            </span>
          </div>
          <span
            id="profile-live-bmi-pill"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EAF4F0] px-2.5 py-0.5 text-[10.5px] font-bold text-[#225E4A] tabular-nums"
          >
            <span>BMI {currentBmi.toFixed(1)}</span>
            <ArrowRight className="h-2.5 w-2.5 opacity-70" />
            <span>{targetBmi.toFixed(1)}</span>
          </span>
        </div>

        {/* Height (cm), Current Weight (kg), Optional Birth Year */}
        <div className="grid grid-cols-3 gap-2.5 items-end">
          <div className="flex flex-col justify-end">
            <label
              htmlFor="profile-height-input"
              className="text-[11px] font-semibold text-[#5F6B66] whitespace-nowrap"
            >
              {t.onboarding.heightLabel}
            </label>
            <input
              id="profile-height-input"
              type="number"
              inputMode="numeric"
              min={100}
              max={230}
              placeholder="150"
              value={heightInput}
              onChange={(e) => {
                const raw = e.target.value;
                setHeightInput(raw);
                const num = parseFloat(raw);
                if (Number.isFinite(num) && num >= 100 && num <= 230) {
                  updateProfile({ height_cm: Math.round(num) });
                }
              }}
              onBlur={() => {
                if (!isHeightInputValid) {
                  setHeightInput(String(profile.height_cm ?? 158));
                }
              }}
              className={`mt-1 h-[40px] w-full rounded-xl border bg-[#FAF9F6] px-2.5 text-sm font-bold tabular-nums text-[#1E2421] focus:bg-white focus:outline-none ${
                heightInput.trim() !== '' && !isHeightInputValid
                  ? 'border-[#E5A13B] focus:border-[#E5A13B]'
                  : 'border-[#DFDCD2] focus:border-[#2F7D63]'
              }`}
            />
          </div>

          <div className="flex flex-col justify-end">
            <label
              htmlFor="profile-weight-input"
              className="text-[11px] font-semibold text-[#5F6B66] whitespace-nowrap"
            >
              {locale === 'vi' ? 'Hiện tại (kg)' : 'Current (kg)'}
            </label>
            <input
              id="profile-weight-input"
              type="number"
              inputMode="decimal"
              step="0.1"
              min={25}
              max={250}
              placeholder="47.5"
              value={weightInput}
              onChange={(e) => {
                const raw = e.target.value;
                setWeightInput(raw);
                const num = parseFloat(raw);
                if (Number.isFinite(num) && num >= 25 && num <= 250) {
                  upsertCurrentWeight(num);
                }
              }}
              onBlur={() => {
                const num = parseFloat(weightInput);
                if (!Number.isFinite(num) || num < 25 || num > 250) {
                  setWeightInput(currentWeightKg.toFixed(1));
                }
              }}
              className="mt-1 h-[40px] w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-2.5 text-sm font-bold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col justify-end">
            <label
              htmlFor="profile-birth-year-input"
              className="text-[11px] font-semibold text-[#5F6B66] whitespace-nowrap"
            >
              {t.onboarding.birthYearLabel}
            </label>
            <input
              id="profile-birth-year-input"
              type="number"
              inputMode="numeric"
              min={1925}
              max={currentYear - 12}
              placeholder="1995"
              value={birthYearInput}
              onChange={(e) => {
                const raw = e.target.value;
                setBirthYearInput(raw);
                if (raw.trim() === '') {
                  updateProfile({ birth_year: null });
                } else {
                  const y = parseInt(raw, 10);
                  if (Number.isFinite(y) && y >= 1925 && y <= currentYear - 12) {
                    updateProfile({ birth_year: y });
                  }
                }
              }}
              className="mt-1 h-[40px] w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-2.5 text-sm font-bold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {heightInput.trim() !== '' && !isHeightInputValid && (
          <p className="rounded-xl border border-[#E5A13B]/40 bg-[#FDF5E6] px-3 py-1.5 text-[11px] font-medium text-[#8A5A12]">
            {locale === 'vi'
              ? 'Chiều cao hợp lệ từ 100 đến 230 cm để tính BMI chuẩn xác.'
              : 'Enter a height between 100 and 230 cm for accurate BMI.'}
          </p>
        )}

        {/* Activity Level Selector */}
        <div>
          <label
            htmlFor="profile-activity-select"
            className="block text-xs font-semibold text-[#5F6B66]"
          >
            {t.onboarding.activityLabel}
          </label>
          <StyledSelect
            id="profile-activity-select"
            value={profile.activity_level}
            onChange={(e) =>
              updateProfile({ activity_level: e.target.value as ActivityLevel })
            }
            wrapperClassName="mt-1.5"
          >
            {(['sedentary', 'light', 'moderate'] as ActivityLevel[]).map((lvl) => (
              <option key={lvl} value={lvl}>
                {t.activity[lvl]}
              </option>
            ))}
          </StyledSelect>
        </div>

        {/* Biological Sex Selector (synced with Onboarding) */}
        <BiologicalSexSelector
          value={profile.biological_sex}
          onChange={(nextSex) => updateProfile({ biological_sex: nextSex })}
          idPrefix="profile-bio-sex"
        />

        {/* Live BMI Status + Mifflin-St Jeor BMR/TDEE + Suggested Kcal Apply */}
        <div className="space-y-2 rounded-2xl border border-[#2F7D63]/18 bg-[#EAF4F0]/65 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <span className="font-semibold text-[#1E2421]">
              {t.bmi.currentLabel}: <strong>{currentBmi.toFixed(1)}</strong>{' '}
              <span className="text-[11px] font-medium text-[#225E4A]">
                ({t.bmi.categories[currentBmiCategory]})
              </span>
            </span>
            <span className="text-[11px] font-semibold text-[#5F6B66]">
              {t.bmi.targetLabel}: <strong className="text-[#2F7D63]">{targetBmi.toFixed(1)}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2F7D63]/12 pt-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#225E4A] tabular-nums">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#2F7D63]" />
              <span>{t.biologicalSex.bmrTdeeLine(suggestedEnergy.bmr, suggestedEnergy.tdee)}</span>
            </div>

            {suggestedEnergy.daily_kcal_target !== activeGoal.daily_kcal_target && (
              <button
                id="profile-apply-suggested-kcal-btn"
                type="button"
                onClick={applySuggestedTarget}
                className="inline-flex items-center gap-1 rounded-full bg-[#2F7D63] px-3 py-1 text-[11px] font-bold text-white shadow-2xs hover:bg-[#225E4A] cursor-pointer"
              >
                <Sparkles className="h-3 w-3" />
                {t.biologicalSex.useSuggestedBtn(suggestedEnergy.daily_kcal_target)}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3. One-Time Hand Calibration Card */}
      <section className="rounded-[24px] border border-[#2F7D63]/20 bg-gradient-to-br from-white to-[#EFF7F3] p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421] min-w-0">
            <ClosedFistIcon className="h-4 w-4 shrink-0 text-[#2F7D63]" />
            <span className="truncate">{t.profile.handCardTitle}</span>
          </div>
          {profile.fist_width_mm && (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#EAF4F0] px-2.5 py-0.5 text-[10px] font-bold text-[#225E4A]">
              {t.profile.calibratedFistBadge}
            </span>
          )}
        </div>

        {profile.fist_width_mm && profile.fist_length_mm ? (
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-white/90 border border-[#E5ECE8] p-3">
              <div className="text-[11px] text-[#5F6B66]">
                {t.onboarding.fistWidth} × {t.onboarding.fistLength}
              </div>
              <div className="mt-1 text-sm font-bold text-[#1E2421] tabular-nums">
                {profile.fist_width_mm} × {profile.fist_length_mm} mm
              </div>
            </div>
            <div className="rounded-xl bg-white/90 border border-[#E5ECE8] p-3">
              <div className="text-[11px] text-[#5F6B66]">{t.profile.calibratedViaLabel}</div>
              <div className="mt-1 text-xs font-bold text-[#1E2421]">
                {profile.calibrated_via
                  ? CALIBRATION_OBJECTS[profile.calibrated_via].shortLabel[locale]
                  : '—'}
              </div>
              {formattedCalDate && (
                <div className="mt-0.5 text-[10px] text-[#7C8782]">{formattedCalDate}</div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-white/80 p-3 text-xs text-[#5F6B66]">
            <div className="font-bold text-[#1E2421]">{t.profile.notCalibratedYet}</div>
            <p className="mt-0.5">{t.profile.notCalibratedDesc}</p>
          </div>
        )}

        <button
          id="profile-recalibrate-hand-btn"
          type="button"
          onClick={() => setRecalibrateModalOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#2F7D63]/30 bg-white py-2.5 text-xs font-bold text-[#2F7D63] hover:bg-[#EAF4F0] cursor-pointer"
        >
          <ClosedFistIcon className="h-3.5 w-3.5" />
          {profile.fist_width_mm ? t.profile.recalibrateBtn : t.profile.calibrateNowBtn}
        </button>
      </section>

      {/* 4. Smart Hydration Office-Hours Settings */}
      <section className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421] min-w-0">
            <Bell className="h-4 w-4 shrink-0 text-[#3B9AE1]" />
            <span className="truncate">{t.profile.hydrationCardTitle}</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={db.client_meta.hydration_reminders_enabled}
            onClick={() =>
              setHydrationRemindersEnabled(!db.client_meta.hydration_reminders_enabled)
            }
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
              db.client_meta.hydration_reminders_enabled ? 'bg-[#3B9AE1]' : 'bg-[#D6D2C7]'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                db.client_meta.hydration_reminders_enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#5F6B66]">{t.onboarding.baseWaterLabel}</span>
            <span className="font-bold text-[#237BC0] tabular-nums">
              {formatNumber(profile.base_water_ml, locale)} ml
            </span>
          </div>
          <input
            type="range"
            min={1400}
            max={2800}
            step={100}
            value={profile.base_water_ml}
            onChange={(e) => updateProfile({ base_water_ml: Number(e.target.value) })}
            className="readyby-slider mt-2 w-full"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] font-semibold text-[#5F6B66]">
              {t.onboarding.fromHour}
            </label>
            <StyledSelect
              value={profile.work_start_hour}
              onChange={(e) => updateProfile({ work_start_hour: Number(e.target.value) })}
              wrapperClassName="mt-1"
              className="pl-2.5 pr-7 tabular-nums"
            >
              {[7, 8, 9, 10].map((h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </StyledSelect>
          </div>
          <div>
            <label className="text-[10px] font-semibold text-[#5F6B66]">
              {t.onboarding.toHour}
            </label>
            <StyledSelect
              value={`${profile.work_end_hour}:${db.client_meta.work_end_minute}`}
              onChange={(e) => {
                const [hh, mm] = e.target.value.split(':').map(Number);
                updateProfile({ work_end_hour: hh });
                setWorkEndMinute(mm);
              }}
              wrapperClassName="mt-1"
              className="pl-2.5 pr-7 tabular-nums"
            >
              <option value="17:00">17:00</option>
              <option value="17:30">17:30</option>
              <option value="18:00">18:00</option>
              <option value="18:30">18:30</option>
              <option value="19:00">19:00</option>
            </StyledSelect>
          </div>
          <div>
            <label className="text-[10px] font-semibold text-[#5F6B66]">
              {t.onboarding.intervalLabel}
            </label>
            <StyledSelect
              value={profile.reminder_interval_min}
              onChange={(e) =>
                updateProfile({ reminder_interval_min: Number(e.target.value) })
              }
              wrapperClassName="mt-1"
              className="pl-2.5 pr-7 tabular-nums"
            >
              <option value={60}>{t.onboarding.intervalShort(60)}</option>
              <option value={90}>{t.onboarding.intervalShort(90)}</option>
              <option value={120}>{t.onboarding.intervalShort(120)}</option>
            </StyledSelect>
          </div>
        </div>

        {/* Editable 3 Quick-Tap Container Presets */}
        <div className="border-t border-[#F0EFE9] pt-3 space-y-2">
          <div className="text-xs font-semibold text-[#5F6B66]">
            {t.hydrationUpgrade.presetsSettingTitle}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {hydrationPresetsMl.map((val, idx) => (
              <div key={idx}>
                <label className="text-[10px] font-semibold text-[#7C8782]">
                  {t.hydrationUpgrade.presetLabels[idx]}
                </label>
                <input
                  id={`profile-preset-ml-${idx}`}
                  type="number"
                  min={50}
                  max={1500}
                  step={50}
                  value={val}
                  onChange={(e) => {
                    const nextVal = Math.max(50, Math.min(1500, Number(e.target.value) || 50));
                    const nextPresets: [number, number, number] = [...hydrationPresetsMl] as [
                      number,
                      number,
                      number,
                    ];
                    nextPresets[idx] = nextVal;
                    updateHydrationPresets(nextPresets);
                  }}
                  className="mt-1 w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-2.5 py-2 text-xs font-bold tabular-nums text-[#1E2421] focus:border-[#3B9AE1] focus:bg-white focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Quick 1-Tap Hot Day (+300 ml) Toggle */}
        <button
          id="profile-hot-day-toggle"
          type="button"
          onClick={toggleHotDayToday}
          className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
            isHotDayToday
              ? 'border-[#E5A13B]/45 bg-[#FDF5E6]'
              : 'border-[#ECEAE3] bg-[#FAF9F6]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sun className="h-4 w-4 shrink-0 text-[#E5A13B]" />
            <span className="truncate text-xs font-bold text-[#1E2421]">
              {t.hydrationUpgrade.hotDayTitle}
            </span>
          </div>
          <div
            className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
              isHotDayToday ? 'bg-[#E5A13B]' : 'bg-[#D6D2C7]'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                isHotDayToday ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </div>
        </button>
      </section>

      {/* 5. Cloud Sync & AI Card */}
      <CloudSyncCard />

      {/* 6. Privacy & Data Controls */}
      <section className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <ShieldCheck className="h-4 w-4 text-[#2F7D63]" />
          <span>{t.profile.privacyCardTitle}</span>
        </div>

        <ul className="space-y-1.5 text-xs leading-relaxed text-[#5F6B66]">
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2F7D63]" />
            <span>{t.profile.privacyBullet1}</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2F7D63]" />
            <span>{t.profile.privacyBullet2}</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2F7D63]" />
            <span>{t.profile.privacyBullet3}</span>
          </li>
        </ul>

        <div className="grid grid-cols-1 gap-2 pt-1">
          <button
            id="profile-export-json-btn"
            type="button"
            onClick={exportUserData}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] py-2.5 text-xs font-semibold text-[#1E2421] hover:bg-[#F0EFE9] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#2F7D63]" />
            {t.profile.exportDataBtn}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              id="profile-rerun-onboarding-btn"
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DFDCD2] bg-white px-2 py-2.5 text-xs font-semibold text-[#5F6B66] hover:text-[#1E2421] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              {locale === 'vi' ? 'Mở Onboarding' : 'Onboarding'}
            </button>
            <button
              id="profile-reset-demo-btn"
              type="button"
              onClick={resetDemo}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E5A13B]/40 bg-[#FDF5E6]/70 px-2 py-2.5 text-xs font-semibold text-[#8A5A12] hover:bg-[#FDF5E6] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              {locale === 'vi' ? 'Khôi phục mẫu' : 'Reset Demo'}
            </button>
          </div>

          {/* App Store / Google Play Compliance: Account & Data Deletion */}
          <button
            id="profile-delete-account-btn"
            type="button"
            onClick={() => setDeleteModalOpen(true)}
            className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5A13B]/45 bg-white py-2.5 text-xs font-semibold text-[#8A5A12] hover:bg-[#FDF5E6]/70 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            {locale === 'vi' ? 'Xóa tài khoản & Dữ liệu' : 'Delete Account & Data'}
          </button>
        </div>
      </section>

      {/* Legal Footer Links (/privacy & /terms) */}
      <footer className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-2 pt-1 pb-2 text-[11px] font-medium text-[#7C8782]">
        <a
          id="profile-privacy-link"
          href="/privacy"
          onClick={(e) => {
            e.preventDefault();
            navigateTo('/privacy');
          }}
          className="text-[#2F7D63] font-semibold hover:underline underline-offset-2"
        >
          {locale === 'vi' ? 'Chính sách bảo mật' : 'Privacy Policy'}
        </a>
        <span aria-hidden="true">·</span>
        <a
          id="profile-terms-link"
          href="/terms"
          onClick={(e) => {
            e.preventDefault();
            navigateTo('/terms');
          }}
          className="text-[#2F7D63] font-semibold hover:underline underline-offset-2"
        >
          {locale === 'vi' ? 'Điều khoản sử dụng' : 'Terms of Use'}
        </a>
        <span aria-hidden="true">·</span>
        <a
          href="mailto:nangcaosg@gmail.com"
          className="hover:text-[#2F7D63] underline-offset-2 hover:underline"
        >
          nangcaosg@gmail.com
        </a>
      </footer>

      {/* Delete Account & Data Confirmation Modal (portaled to document.body) */}
      {deleteModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id="delete-account-modal"
            role="dialog"
            aria-modal="true"
            aria-label={locale === 'vi' ? 'Xóa tài khoản & Dữ liệu' : 'Delete Account & Data'}
            onClick={() => !deletingAccount && setDeleteModalOpen(false)}
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#1E2421]/45 backdrop-blur-[2px] sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-fade-up w-full max-w-[420px] rounded-t-[28px] sm:rounded-[28px] bg-[#FAF9F6] p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FDF5E6] text-[#B7791F] border border-[#E5A13B]/35">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#1E2421]">
                      {locale === 'vi' ? 'Xóa tài khoản & toàn bộ dữ liệu?' : 'Delete account & all data?'}
                    </h3>
                    <p className="text-[11px] font-medium text-[#7C8782]">
                      {locale === 'vi'
                        ? 'Hành động này không thể hoàn tác'
                        : 'This action cannot be undone'}
                    </p>
                  </div>
                </div>
                <button
                  id="close-delete-account-modal-btn"
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setDeleteModalOpen(false)}
                  aria-label={t.common.close}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#ECEAE3] bg-white text-[#5F6B66] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-2xl border border-[#ECEAE3] bg-white p-3.5 text-xs leading-relaxed text-[#4A5550] space-y-1.5">
                <p>
                  {locale === 'vi'
                    ? 'ReadyBy sẽ xóa vĩnh viễn toàn bộ hồ sơ, mục tiêu sự kiện, nhật ký bữa ăn, nước uống, cân nặng và ảnh bữa ăn gắn với thiết bị/tài khoản này.'
                    : 'ReadyBy will permanently erase your profile, event goals, meal logs, hydration history, weight logs, and meal photos associated with this device/account.'}
                </p>
                <p className="text-[11px] text-[#7C8782]">
                  {locale === 'vi'
                    ? 'Mẹo: Bạn có thể bấm "Trích xuất dữ liệu (JSON)" trước để lưu bản sao cá nhân.'
                    : 'Tip: You can tap "Export My Data (JSON)" first if you want a personal backup.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  id="cancel-delete-account-btn"
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setDeleteModalOpen(false)}
                  className="rounded-2xl border border-[#DFDCD2] bg-white py-3 text-xs font-bold text-[#5F6B66] hover:text-[#1E2421] cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  id="confirm-delete-account-btn"
                  type="button"
                  disabled={deletingAccount}
                  onClick={async () => {
                    setDeletingAccount(true);
                    await cloudSync.deleteAccountAndData();
                    setDeletingAccount(false);
                    setDeleteModalOpen(false);
                  }}
                  className="rounded-2xl bg-[#9A6518] py-3 text-xs font-bold text-white shadow-xs hover:bg-[#7C5214] disabled:opacity-55 cursor-pointer"
                >
                  {deletingAccount
                    ? locale === 'vi'
                      ? 'Đang xóa...'
                      : 'Deleting...'
                    : locale === 'vi'
                      ? 'Xác nhận xóa vĩnh viễn'
                      : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
