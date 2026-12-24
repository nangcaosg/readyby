import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Activity, ArrowRight, Flame, Sparkles, X } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import {
  calculateBmi,
  calculateRecommendedTargets,
  deriveMacrosForKcal,
  getBmiCategory,
  getLatestMorningWeight,
} from '../../services/nutritionEngine';
import type { ActivityLevel, BiologicalSex } from '../../types/database';
import { formatNumber } from '../../utils/formatters';
import { BiologicalSexSelector } from '../shared/BiologicalSexSelector';
import { StyledSelect } from '../shared/StyledSelect';

interface BodyProfileEditModalProps {
  open: boolean;
  onClose: () => void;
}

export const BodyProfileEditModal: React.FC<BodyProfileEditModalProps> = ({ open, onClose }) => {
  const { profile, activeGoal, weightLogs, locale, t, updateProfile, updateGoal, showToast } =
    useReadyBy();

  const [heightInput, setHeightInput] = useState(String(profile.height_cm ?? 158));
  const [birthYearInput, setBirthYearInput] = useState(
    profile.birth_year ? String(profile.birth_year) : ''
  );
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex>(
    profile.biological_sex ?? 'unspecified'
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activity_level);
  const [applySuggestedKcal, setApplySuggestedKcal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setHeightInput(String(profile.height_cm ?? 158));
    setBirthYearInput(profile.birth_year ? String(profile.birth_year) : '');
    setBiologicalSex(profile.biological_sex ?? 'unspecified');
    setActivityLevel(profile.activity_level);
    setApplySuggestedKcal(false);
    setErrorMsg(null);
  }, [open, profile.activity_level, profile.biological_sex, profile.birth_year, profile.height_cm]);

  const currentWeightKg = useMemo(
    () => getLatestMorningWeight(weightLogs, activeGoal.start_weight_kg ?? 47.5),
    [activeGoal.start_weight_kg, weightLogs]
  );

  const currentYear = new Date().getFullYear();
  const parsedHeight = parseFloat(heightInput);
  const isHeightValid = Number.isFinite(parsedHeight) && parsedHeight >= 100 && parsedHeight <= 230;
  const previewHeightCm = isHeightValid ? Math.round(parsedHeight) : (profile.height_cm ?? 158);

  const trimmedBirthYear = birthYearInput.trim();
  const parsedBirthYear = parseInt(trimmedBirthYear, 10);
  const isBirthYearValid =
    trimmedBirthYear === '' ||
    (Number.isFinite(parsedBirthYear) &&
      parsedBirthYear >= 1925 &&
      parsedBirthYear <= currentYear - 12);
  const previewBirthYear: number | null =
    trimmedBirthYear !== '' && isBirthYearValid ? parsedBirthYear : null;

  const targetWeightKg = activeGoal.target_weight_kg ?? currentWeightKg;
  const previewCurrentBmi = calculateBmi(currentWeightKg, previewHeightCm);
  const previewTargetBmi = calculateBmi(targetWeightKg, previewHeightCm);
  const previewBmiCategory = getBmiCategory(previewCurrentBmi);

  const previewEnergy = useMemo(
    () =>
      calculateRecommendedTargets({
        height_cm: previewHeightCm,
        weight_kg: currentWeightKg,
        birth_year: previewBirthYear,
        biological_sex: biologicalSex,
        activity_level: activityLevel,
        goal_type: activeGoal.goal_type,
        target_weight_kg: activeGoal.target_weight_kg,
        target_date: activeGoal.target_date,
      }),
    [
      activeGoal.goal_type,
      activeGoal.target_date,
      activeGoal.target_weight_kg,
      activityLevel,
      biologicalSex,
      currentWeightKg,
      previewBirthYear,
      previewHeightCm,
    ]
  );

  if (!open || typeof document === 'undefined') return null;

  const isVi = locale === 'vi';
  const suggestedDiffers = previewEnergy.daily_kcal_target !== activeGoal.daily_kcal_target;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHeightValid) {
      setErrorMsg(
        isVi
          ? 'Vui lòng nhập chiều cao hợp lệ từ 100 đến 230 cm.'
          : 'Please enter a valid height between 100 and 230 cm.'
      );
      return;
    }
    if (!isBirthYearValid) {
      setErrorMsg(
        isVi
          ? `Vui lòng nhập năm sinh từ 1925 đến ${currentYear - 12} hoặc để trống.`
          : `Please enter a birth year between 1925 and ${currentYear - 12}, or leave blank.`
      );
      return;
    }

    updateProfile({
      height_cm: Math.round(parsedHeight),
      birth_year: previewBirthYear,
      biological_sex: biologicalSex,
      activity_level: activityLevel,
    });

    if (applySuggestedKcal && suggestedDiffers) {
      const macros = deriveMacrosForKcal(previewEnergy.daily_kcal_target, activeGoal.goal_type);
      updateGoal({
        daily_kcal_target: previewEnergy.daily_kcal_target,
        ...macros,
      });
    }

    showToast(t.common.savedToast);
    onClose();
  };

  return createPortal(
    <div
      id="body-profile-edit-modal"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Chỉnh sửa thông tin cơ thể' : 'Edit Body Profile'}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#1E2421]/45 backdrop-blur-[2px] sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-up max-h-[90dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[#FAF9F6] p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF4F0] text-[#2F7D63]">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1E2421]">
                {isVi ? 'Chỉnh sửa thông tin cơ thể' : 'Edit Body Profile'}
              </h2>
              <p className="text-[11px] text-[#5F6B66]">
                {isVi
                  ? 'Dùng để tính chính xác BMI và năng lượng BMR/TDEE'
                  : 'Used to recalculate BMI and BMR/TDEE energy needs'}
              </p>
            </div>
          </div>
          <button
            id="close-body-profile-modal-btn"
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#ECEAE3] bg-white text-[#5F6B66] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          {/* Height (cm) & Birth Year */}
          <div className="grid grid-cols-2 gap-3 items-end rounded-2xl border border-[#ECEAE3] bg-white p-3.5">
            <div className="flex flex-col justify-end">
              <label
                htmlFor="modal-height-input"
                className="text-xs font-semibold text-[#5F6B66]"
              >
                {t.onboarding.heightLabel} <span className="text-[#2F7D63]">*</span>
              </label>
              <input
                id="modal-height-input"
                type="number"
                inputMode="numeric"
                required
                min={100}
                max={230}
                placeholder="150"
                value={heightInput}
                onChange={(e) => {
                  setHeightInput(e.target.value);
                  setErrorMsg(null);
                }}
                className={`mt-1.5 h-[42px] w-full rounded-xl border bg-[#FAF9F6] px-3 text-sm font-bold tabular-nums text-[#1E2421] focus:bg-white focus:outline-none ${
                  heightInput.trim() !== '' && !isHeightValid
                    ? 'border-[#E5A13B] focus:border-[#E5A13B]'
                    : 'border-[#DFDCD2] focus:border-[#2F7D63]'
                }`}
              />
            </div>

            <div className="flex flex-col justify-end">
              <label
                htmlFor="modal-birth-year-input"
                className="text-xs font-semibold text-[#5F6B66]"
              >
                {t.onboarding.birthYearLabel}
              </label>
              <input
                id="modal-birth-year-input"
                type="number"
                inputMode="numeric"
                min={1925}
                max={currentYear - 12}
                placeholder="1995"
                value={birthYearInput}
                onChange={(e) => {
                  setBirthYearInput(e.target.value);
                  setErrorMsg(null);
                }}
                className="mt-1.5 h-[42px] w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] px-3 text-sm font-bold tabular-nums text-[#1E2421] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Biological Sex & Activity Level */}
          <div className="rounded-2xl border border-[#ECEAE3] bg-white p-3.5 space-y-3.5">
            <BiologicalSexSelector
              value={biologicalSex}
              onChange={setBiologicalSex}
              idPrefix="modal-bio-sex"
            />

            <div>
              <label
                htmlFor="modal-activity-select"
                className="block text-xs font-semibold text-[#5F6B66]"
              >
                {t.onboarding.activityLabel}
              </label>
              <StyledSelect
                id="modal-activity-select"
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                wrapperClassName="mt-1.5"
              >
                {(['sedentary', 'light', 'moderate'] as ActivityLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {t.activity[lvl]}
                  </option>
                ))}
              </StyledSelect>
            </div>
          </div>

          {/* Live Recalculated BMI & BMR/TDEE Preview */}
          <div
            id="modal-live-recalc-preview"
            className="rounded-2xl border border-[#2F7D63]/20 bg-[#EAF4F0]/65 p-3.5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#1E2421]">
                <Activity className="h-3.5 w-3.5 text-[#2F7D63]" />
                <span>BMI {previewCurrentBmi.toFixed(1)}</span>
                <ArrowRight className="h-3 w-3 text-[#7C8782]" />
                <span className="text-[#2F7D63]">{previewTargetBmi.toFixed(1)}</span>
              </span>
              <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#225E4A]">
                {t.bmi.categories[previewBmiCategory]}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#225E4A] tabular-nums">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#2F7D63]" />
              <span>{t.biologicalSex.bmrTdeeLine(previewEnergy.bmr, previewEnergy.tdee)}</span>
            </div>

            {suggestedDiffers && (
              <label className="flex items-center gap-2 pt-1.5 border-t border-[#2F7D63]/12 text-[11px] font-semibold text-[#225E4A] cursor-pointer">
                <input
                  id="modal-apply-suggested-kcal"
                  type="checkbox"
                  checked={applySuggestedKcal}
                  onChange={(e) => setApplySuggestedKcal(e.target.checked)}
                  className="h-4 w-4 rounded border-[#2F7D63] accent-[#2F7D63] cursor-pointer"
                />
                <Sparkles className="h-3 w-3 shrink-0 text-[#2F7D63]" />
                <span>
                  {isVi
                    ? `Cập nhật mục tiêu calo sang mức đề xuất (${formatNumber(previewEnergy.daily_kcal_target, locale)} kcal)`
                    : `Also update daily calorie target to suggested (${formatNumber(previewEnergy.daily_kcal_target, locale)} kcal)`}
                </span>
              </label>
            )}
          </div>

          {errorMsg && (
            <p
              id="body-profile-modal-error"
              role="alert"
              className="rounded-xl border border-[#E5A13B]/40 bg-[#FDF5E6] px-3 py-2 text-xs font-medium text-[#8A5A12]"
            >
              {errorMsg}
            </p>
          )}

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-[#DFDCD2] bg-white py-3 text-xs font-bold text-[#5F6B66] hover:text-[#1E2421] cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              id="save-body-profile-btn"
              type="submit"
              className="rounded-2xl bg-[#2F7D63] py-3 text-xs font-bold text-white shadow-xs hover:bg-[#225E4A] cursor-pointer"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
