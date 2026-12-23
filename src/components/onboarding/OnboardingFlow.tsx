import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Droplets, RotateCcw, Sparkles } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { localizeSeedText } from '../../data/mockSeed';
import {
  calculateRecommendedTargets,
  deriveMacrosForKcal,
  SAFE_WEIGHT_LOSS_KCAL_FLOOR,
} from '../../services/nutritionEngine';
import type {
  ActivityLevel,
  BiologicalSex,
  CalibrationRef,
  GoalType,
  RegionCode,
} from '../../types/database';
import { BiologicalSexSelector } from '../shared/BiologicalSexSelector';
import { HandCalibrationStep } from './HandCalibrationStep';

const GOAL_TYPES: GoalType[] = ['weight_loss', 'more_veggies', 'high_protein', 'low_sodium'];
const REGIONS: Array<{ code: RegionCode; label: string }> = [
  { code: 'VN', label: '🇻🇳 VN' },
  { code: 'US', label: '🇺🇸 US' },
  { code: 'EU', label: '🇪🇺 EU' },
  { code: 'JP', label: '🇯🇵 JP' },
];

export const OnboardingFlow: React.FC = () => {
  const {
    profile,
    activeGoal,
    locale,
    setLocale,
    t,
    completeOnboarding,
    skipOnboardingToDemo,
  } = useReadyBy();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1 state
  const [displayName, setDisplayName] = useState(profile.display_name ?? 'Minh Anh');
  const [regionCode, setRegionCode] = useState<RegionCode>(profile.region_code);
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex>(
    profile.biological_sex ?? 'unspecified'
  );
  const [heightCm, setHeightCm] = useState<number>(profile.height_cm ?? 158);
  const [currentWeightKg, setCurrentWeightKg] = useState<number>(activeGoal.start_weight_kg ?? 47.5);
  const [birthYear, setBirthYear] = useState<number>(profile.birth_year ?? 1997);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activity_level);
  const [goalType, setGoalType] = useState<GoalType>(activeGoal.goal_type);

  // Step 2 state
  const [eventTitle, setEventTitle] = useState<string>(
    localizeSeedText(activeGoal.title, locale) || (locale === 'vi' ? 'Đón Tết 2027' : 'Tết 2027')
  );
  const [targetDate, setTargetDate] = useState<string>(activeGoal.target_date);
  const [targetWeightKg, setTargetWeightKg] = useState<number>(activeGoal.target_weight_kg ?? 45.0);
  const [manualKcalOverride, setManualKcalOverride] = useState<number | null>(null);

  // Step 3 state (Hand Calibration)
  const [calibratedHand, setCalibratedHand] = useState<{
    fist_width_mm: number;
    fist_length_mm: number;
    calibrated_via: CalibrationRef;
  } | null>(
    profile.fist_width_mm && profile.fist_length_mm && profile.calibrated_via
      ? {
          fist_width_mm: profile.fist_width_mm,
          fist_length_mm: profile.fist_length_mm,
          calibrated_via: profile.calibrated_via,
        }
      : null
  );

  // Step 4 state (Hydration)
  const [baseWaterMl, setBaseWaterMl] = useState<number>(profile.base_water_ml);
  const [workStartHour, setWorkStartHour] = useState<number>(profile.work_start_hour);
  const [workEndHour, setWorkEndHour] = useState<number>(profile.work_end_hour);
  const [workEndMinute, setWorkEndMinute] = useState<number>(30);
  const [reminderIntervalMin, setReminderIntervalMin] = useState<number>(
    profile.reminder_interval_min
  );

  const recommended = useMemo(
    () =>
      calculateRecommendedTargets({
        height_cm: heightCm || 160,
        weight_kg: currentWeightKg || 50,
        birth_year: birthYear || null,
        biological_sex: biologicalSex,
        activity_level: activityLevel,
        goal_type: goalType,
        target_weight_kg: targetWeightKg,
        target_date: targetDate,
      }),
    [
      activityLevel,
      biologicalSex,
      birthYear,
      currentWeightKg,
      goalType,
      heightCm,
      targetDate,
      targetWeightKg,
    ]
  );

  const effectiveKcal = manualKcalOverride ?? recommended.daily_kcal_target;
  const effectiveMacros = useMemo(
    () => deriveMacrosForKcal(effectiveKcal, goalType),
    [effectiveKcal, goalType]
  );

  const defaultRefForRegion: CalibrationRef =
    regionCode === 'VN'
      ? 'VND_10000'
      : regionCode === 'US'
        ? 'US_QUARTER'
        : regionCode === 'EU'
          ? 'EUR_1'
          : 'JPY_100';

  const handleFinish = () => {
    completeOnboarding({
      profilePatch: {
        display_name: displayName.trim() || 'Minh Anh',
        locale,
        region_code: regionCode,
        biological_sex: biologicalSex,
        height_cm: heightCm,
        birth_year: birthYear,
        activity_level: activityLevel,
        base_water_ml: baseWaterMl,
        work_start_hour: workStartHour,
        work_end_hour: workEndHour,
        reminder_interval_min: reminderIntervalMin,
        ...(calibratedHand
          ? {
              fist_width_mm: calibratedHand.fist_width_mm,
              fist_length_mm: calibratedHand.fist_length_mm,
              calibrated_via: calibratedHand.calibrated_via,
              calibrated_at: new Date().toISOString(),
              default_scale_ref: 'USER_FIST' as const,
            }
          : {
              fist_width_mm: null,
              fist_length_mm: null,
              calibrated_via: null,
              calibrated_at: null,
              default_scale_ref: 'NONE' as const,
            }),
      },
      goalPatch: {
        title: eventTitle.trim() || (locale === 'vi' ? 'Đón Tết 2027' : 'Tết 2027'),
        goal_type: goalType,
        target_date: targetDate,
        start_weight_kg: currentWeightKg,
        target_weight_kg: targetWeightKg,
        daily_kcal_target: effectiveKcal,
        daily_protein_g: effectiveMacros.daily_protein_g,
        daily_carbs_g: effectiveMacros.daily_carbs_g,
        daily_fat_g: effectiveMacros.daily_fat_g,
        daily_fiber_g: effectiveMacros.daily_fiber_g,
      },
      currentWeightKg,
      workEndMinute,
    });
  };

  return (
    <div className="min-h-dvh w-full flex justify-center sm:py-5 sm:px-4">
      <div className="flex min-h-dvh sm:min-h-[820px] w-full max-w-[440px] flex-col bg-[#FAF9F6] sm:rounded-[32px] sm:border sm:border-[#E7E4DC] sm:shadow-[0_24px_60px_-24px_rgba(30,36,33,0.16)] overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <button
            id="onboarding-brand-home-btn"
            type="button"
            onClick={skipOnboardingToDemo}
            aria-label={t.appName}
            className="flex items-center rounded-lg transition-opacity hover:opacity-90 active:opacity-75 cursor-pointer"
          >
            <img
              src="/readyby-wordmark.png"
              alt="ReadyBy"
              className="h-7 w-auto max-w-[138px] object-contain"
            />
          </button>
          <div className="flex items-center gap-2">
            <button
              id="onboarding-skip-demo-btn"
              type="button"
              onClick={skipOnboardingToDemo}
              className="rounded-full bg-[#EAF4F0] px-3 py-1.5 text-xs font-semibold text-[#2F7D63] transition-colors hover:bg-[#DCEEE6] cursor-pointer"
            >
              {t.common.skipToDemo}
            </button>
            <div className="flex items-center rounded-full border border-[#E5E2D9] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setLocale('vi')}
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                  locale === 'vi' ? 'bg-[#2F7D63] text-white' : 'text-[#5F6B66]'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                  locale === 'en' ? 'bg-[#2F7D63] text-white' : 'text-[#5F6B66]'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>

        {/* Step Progress Indicator */}
        <div className="px-5 pb-4">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#5F6B66] mb-1.5">
            <span>{t.onboarding.stepOf(step, 4)}</span>
            <span className="text-[#2F7D63]">{t.onboarding.welcomePill}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  s <= step ? 'bg-[#2F7D63]' : 'bg-[#E6E3DA]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto px-5 pb-6">
          {step === 1 && (
            <div className="space-y-4 animate-fade-up">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#1E2421]">
                  {t.onboarding.step1Title}
                </h1>
                <p className="mt-1 text-sm text-[#5F6B66] leading-relaxed">
                  {t.onboarding.step1Sub}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAE3] bg-white p-4 space-y-3.5 shadow-2xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#5F6B66]">
                      {t.onboarding.nameLabel}
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={t.onboarding.namePlaceholder}
                      className="mt-1 w-full rounded-xl border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#5F6B66]">
                      {t.onboarding.regionLabel}
                    </label>
                    <div className="mt-1 grid grid-cols-2 gap-1">
                      {REGIONS.map((r) => (
                        <button
                          key={r.code}
                          type="button"
                          onClick={() => setRegionCode(r.code)}
                          className={`rounded-lg py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            regionCode === r.code
                              ? 'bg-[#2F7D63] text-white'
                              : 'bg-[#FAF9F6] text-[#5F6B66] hover:bg-[#EFECE4]'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 items-end">
                  <div className="flex flex-col justify-end">
                    <label className="text-[11px] font-semibold text-[#5F6B66] whitespace-nowrap">
                      {t.onboarding.heightLabel}
                    </label>
                    <input
                      type="number"
                      min={130}
                      max={220}
                      value={heightCm}
                      onChange={(e) => setHeightCm(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-2 text-sm font-semibold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <label className="text-[11px] font-semibold text-[#5F6B66] whitespace-nowrap">
                      {locale === 'vi' ? 'Cân nặng (kg)' : 'Weight (kg)'}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={30}
                      max={180}
                      value={currentWeightKg}
                      onChange={(e) => setCurrentWeightKg(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-2 text-sm font-semibold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <label className="text-[11px] font-semibold text-[#5F6B66] whitespace-nowrap">
                      {t.onboarding.birthYearLabel}
                    </label>
                    <input
                      type="number"
                      min={1945}
                      max={2010}
                      value={birthYear}
                      onChange={(e) => setBirthYear(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-2 text-sm font-semibold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Inclusive Biological Sex Selector */}
                <BiologicalSexSelector
                  value={biologicalSex}
                  onChange={(nextSex) => {
                    setBiologicalSex(nextSex);
                    setManualKcalOverride(null);
                  }}
                  idPrefix="onboarding-bio-sex"
                />

                <div>
                  <label className="text-xs font-semibold text-[#5F6B66]">
                    {t.onboarding.activityLabel}
                  </label>
                  <div className="mt-1.5 space-y-1.5">
                    {(['sedentary', 'light', 'moderate'] as ActivityLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => {
                          setActivityLevel(lvl);
                          setManualKcalOverride(null);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer ${
                          activityLevel === lvl
                            ? 'border-[#2F7D63] bg-[#EAF4F0]/70 text-[#225E4A]'
                            : 'border-[#ECEAE3] bg-[#FAF9F6] text-[#5F6B66] hover:bg-white'
                        }`}
                      >
                        <span>{t.activity[lvl]}</span>
                        <span
                          className={`h-3.5 w-3.5 rounded-full border-2 ${
                            activityLevel === lvl
                              ? 'border-[#2F7D63] bg-[#2F7D63]'
                              : 'border-[#C9C4B8]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#5F6B66]">
                  {t.onboarding.goalTypeLabel}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {GOAL_TYPES.map((g) => {
                    const selected = goalType === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          setGoalType(g);
                          setManualKcalOverride(null);
                        }}
                        className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[#2F7D63] bg-[#EAF4F0]/75 shadow-xs'
                            : 'border-[#ECEAE3] bg-white hover:border-[#CBC6BA]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#1E2421]">{t.goals[g]}</div>
                        <div className="mt-1 text-[11px] leading-snug text-[#5F6B66]">
                          {t.goalDesc[g]}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fade-up">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#1E2421]">
                  {t.onboarding.step2Title}
                </h1>
                <p className="mt-1 text-sm text-[#5F6B66] leading-relaxed">
                  {t.onboarding.step2Sub}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAE3] bg-white p-4 space-y-4 shadow-2xs">
                <div>
                  <label className="text-xs font-semibold text-[#5F6B66]">
                    {t.onboarding.eventTitleLabel}
                  </label>
                  <input
                    type="text"
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder={t.onboarding.eventPlaceholder}
                    className="mt-1.5 w-full rounded-xl border border-[#E2DFD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm font-semibold text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {t.onboarding.eventPresets.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setEventTitle(preset)}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          eventTitle === preset
                            ? 'bg-[#2F7D63] text-white'
                            : 'bg-[#FAF9F6] text-[#5F6B66] border border-[#E5E2D9] hover:border-[#2F7D63]/50'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5F6B66]">
                      <Calendar className="h-3.5 w-3.5 text-[#2F7D63]" />
                      {t.onboarding.targetDateLabel}
                    </label>
                    <input
                      type="date"
                      value={targetDate}
                      onChange={(e) => setTargetDate(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-2.5 text-sm font-semibold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#5F6B66]">
                      {t.onboarding.targetWeightLabel}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={30}
                      max={160}
                      value={targetWeightKg}
                      onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-xl border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-2.5 text-sm font-semibold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Calculated Calm Target Preview + Manual Fine-Tune Slider */}
              <div className="rounded-2xl border border-[#2F7D63]/20 bg-[#EAF4F0]/70 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#225E4A]">
                    <Sparkles className="h-4 w-4 text-[#2F7D63]" />
                    <span>{t.onboarding.recommendedDaily}</span>
                  </div>
                  {manualKcalOverride !== null &&
                    manualKcalOverride !== recommended.daily_kcal_target && (
                      <button
                        type="button"
                        onClick={() => setManualKcalOverride(null)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2F7D63] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        {recommended.daily_kcal_target}
                      </button>
                    )}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-baseline gap-1.5">
                    <span
                      id="onboarding-kcal-display"
                      className="text-3xl font-bold text-[#1E2421] tabular-nums"
                    >
                      {effectiveKcal.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')}
                    </span>
                    <span className="text-sm font-semibold text-[#2F7D63]">
                      kcal / {t.common.days}
                    </span>
                  </div>

                  <input
                    id="onboarding-kcal-input"
                    type="number"
                    min={SAFE_WEIGHT_LOSS_KCAL_FLOOR}
                    max={3200}
                    step={10}
                    value={effectiveKcal}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!Number.isNaN(val)) {
                        setManualKcalOverride(
                          Math.max(SAFE_WEIGHT_LOSS_KCAL_FLOOR, Math.min(3200, val))
                        );
                      }
                    }}
                    aria-label={t.biologicalSex.fineTuneLabel}
                    className="w-22 rounded-xl border border-[#2F7D63]/30 bg-white px-2.5 py-1.5 text-right text-sm font-bold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:outline-none"
                  />
                </div>

                {/* Manual Fine-Tune Slider */}
                <div>
                  <input
                    id="onboarding-kcal-slider"
                    type="range"
                    min={SAFE_WEIGHT_LOSS_KCAL_FLOOR}
                    max={3000}
                    step={10}
                    value={Math.min(3000, effectiveKcal)}
                    onChange={(e) => setManualKcalOverride(Number(e.target.value))}
                    className="readyby-slider w-full"
                  />
                  <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-[#3E6356] tabular-nums">
                    <span>{t.biologicalSex.bmrTdeeLine(recommended.bmr, recommended.tdee)}</span>
                    <span>≥ {SAFE_WEIGHT_LOSS_KCAL_FLOOR.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-xl bg-white/85 px-2 py-1.5">
                    <div className="text-[10px] font-medium text-[#5F6B66]">{t.macros.protein}</div>
                    <div className="text-xs font-bold text-[#1E2421] tabular-nums">{effectiveMacros.daily_protein_g}g</div>
                  </div>
                  <div className="rounded-xl bg-white/85 px-2 py-1.5">
                    <div className="text-[10px] font-medium text-[#5F6B66]">{t.macros.carbs}</div>
                    <div className="text-xs font-bold text-[#1E2421] tabular-nums">{effectiveMacros.daily_carbs_g}g</div>
                  </div>
                  <div className="rounded-xl bg-white/85 px-2 py-1.5">
                    <div className="text-[10px] font-medium text-[#5F6B66]">{t.macros.fat}</div>
                    <div className="text-xs font-bold text-[#1E2421] tabular-nums">{effectiveMacros.daily_fat_g}g</div>
                  </div>
                  <div className="rounded-xl bg-white/85 px-2 py-1.5">
                    <div className="text-[10px] font-medium text-[#5F6B66]">
                      {locale === 'vi' ? 'Chất xơ' : 'Fiber'}
                    </div>
                    <div className="text-xs font-bold text-[#1E2421] tabular-nums">{effectiveMacros.daily_fiber_g}g</div>
                  </div>
                </div>
                <p className="text-[11px] text-[#3E6356]">{t.biologicalSex.safeFloorHint}</p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-fade-up">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#1E2421]">
                  {t.onboarding.step3Title}
                </h1>
                <p className="mt-1 text-sm text-[#5F6B66] leading-relaxed">
                  {t.onboarding.step3Sub}
                </p>
              </div>

              <HandCalibrationStep
                locale={locale}
                t={t}
                initialRef={calibratedHand?.calibrated_via ?? defaultRefForRegion}
                initialWidthMm={calibratedHand?.fist_width_mm}
                initialLengthMm={calibratedHand?.fist_length_mm}
                onCalibrated={(res) => setCalibratedHand(res)}
                onSkip={() => {
                  setCalibratedHand(null);
                  setStep(4);
                }}
              />
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 animate-fade-up">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#1E2421]">
                  {t.onboarding.step4Title}
                </h1>
                <p className="mt-1 text-sm text-[#5F6B66] leading-relaxed">
                  {t.onboarding.step4Sub}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAE3] bg-white p-4 space-y-4 shadow-2xs">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5F6B66]">
                      <Droplets className="h-4 w-4 text-[#3B9AE1]" />
                      {t.onboarding.baseWaterLabel}
                    </label>
                    <span className="text-base font-bold text-[#3B9AE1] tabular-nums">
                      {baseWaterMl.toLocaleString()} ml
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1400}
                    max={2800}
                    step={100}
                    value={baseWaterMl}
                    onChange={(e) => setBaseWaterMl(Number(e.target.value))}
                    className="readyby-slider mt-3 w-full"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-[#7C8782] tabular-nums">
                    <span>1,400 ml</span>
                    <span>2,000 ml</span>
                    <span>2,800 ml</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5F6B66]">
                    {t.onboarding.workHoursLabel}
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[11px] text-[#7C8782]">{t.onboarding.fromHour}</span>
                      <select
                        value={workStartHour}
                        onChange={(e) => setWorkStartHour(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-2 text-sm font-semibold tabular-nums text-[#1E2421]"
                      >
                        {[7, 8, 9, 10].map((h) => (
                          <option key={h} value={h}>
                            {String(h).padStart(2, '0')}:00
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#7C8782]">{t.onboarding.toHour}</span>
                      <select
                        value={`${workEndHour}:${workEndMinute}`}
                        onChange={(e) => {
                          const [hh, mm] = e.target.value.split(':').map(Number);
                          setWorkEndHour(hh);
                          setWorkEndMinute(mm);
                        }}
                        className="mt-1 w-full rounded-xl border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-2 text-sm font-semibold tabular-nums text-[#1E2421]"
                      >
                        <option value="17:00">17:00</option>
                        <option value="17:30">17:30</option>
                        <option value="18:00">18:00</option>
                        <option value="18:30">18:30</option>
                        <option value="19:00">19:00</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5F6B66]">
                    {t.onboarding.intervalLabel}
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {[60, 90, 120].map((min) => (
                      <button
                        key={min}
                        type="button"
                        onClick={() => setReminderIntervalMin(min)}
                        className={`rounded-xl border py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                          reminderIntervalMin === min
                            ? 'border-[#3B9AE1] bg-[#EBF5FD] text-[#1D6FA8]'
                            : 'border-[#ECEAE3] bg-[#FAF9F6] text-[#5F6B66]'
                        }`}
                      >
                        {t.onboarding.everyMin(min)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Navigation Footer */}
        <div className="border-t border-[#ECEAE3] bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#E5E2D9] bg-[#FAF9F6] text-[#1E2421] hover:bg-[#EFECE4] cursor-pointer"
                aria-label={t.common.back}
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            {step < 4 ? (
              <button
                id={`onboarding-next-step-${step}`}
                type="button"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#2F7D63] text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#225E4A] cursor-pointer"
              >
                {t.common.next}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                id="onboarding-finish-btn"
                type="button"
                onClick={handleFinish}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#2F7D63] text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#225E4A] cursor-pointer"
              >
                {t.onboarding.finishCta}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
