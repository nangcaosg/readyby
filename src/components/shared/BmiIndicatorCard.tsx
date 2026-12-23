import React from 'react';
import { Activity, ArrowRight } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import {
  calculateBmi,
  getBmiCategory,
  getBmiPositionPct,
  getLatestMorningWeight,
  type BmiCategory,
} from '../../services/nutritionEngine';

interface BmiIndicatorCardProps {
  variant?: 'compact' | 'full';
}

const CATEGORY_STYLES: Record<BmiCategory, { pill: string; dot: string; text: string }> = {
  underweight: {
    pill: 'bg-[#EBF5FD] text-[#1D6FA8] border-[#3B9AE1]/25',
    dot: 'bg-[#3B9AE1]',
    text: 'text-[#1D6FA8]',
  },
  healthy: {
    pill: 'bg-[#EAF4F0] text-[#225E4A] border-[#2F7D63]/20',
    dot: 'bg-[#2F7D63]',
    text: 'text-[#225E4A]',
  },
  mildly_above: {
    pill: 'bg-[#FDF5E6] text-[#9A6518] border-[#E5A13B]/30',
    dot: 'bg-[#E5A13B]',
    text: 'text-[#9A6518]',
  },
  higher: {
    pill: 'bg-[#FDF5E6] text-[#8A5A12] border-[#E5A13B]/40',
    dot: 'bg-[#D48A29]',
    text: 'text-[#8A5A12]',
  },
};

export const BmiIndicatorCard: React.FC<BmiIndicatorCardProps> = ({ variant = 'full' }) => {
  const { profile, activeGoal, weightLogs, t } = useReadyBy();

  const heightCm = profile.height_cm ?? 158;
  const fallbackWeight = activeGoal.start_weight_kg ?? 47.5;
  const currentWeightKg = getLatestMorningWeight(weightLogs, fallbackWeight);
  const targetWeightKg = activeGoal.target_weight_kg ?? currentWeightKg;

  const currentBmi = calculateBmi(currentWeightKg, heightCm);
  const targetBmi = calculateBmi(targetWeightKg, heightCm);

  const currentCategory = getBmiCategory(currentBmi);
  const targetCategory = getBmiCategory(targetBmi);

  const currentStyle = CATEGORY_STYLES[currentCategory];
  const targetStyle = CATEGORY_STYLES[targetCategory];

  const currentPct = getBmiPositionPct(currentBmi);
  const targetPct = getBmiPositionPct(targetBmi);

  const gentleNote =
    targetCategory === 'underweight'
      ? t.bmi.gentleUnderweightTargetNote
      : currentCategory === 'healthy' && targetCategory === 'healthy'
        ? t.bmi.gentleHealthyNote
        : t.bmi.gentleProgressNote;

  // Segment widths across BMI 15..29 (total span = 14):
  // <18.5: 3.5/14 = 25%, 18.5-23: 4.5/14 = 32.14%, 23-25: 2/14 = 14.29%, >=25: 4/14 = 28.57%
  const renderZoneBar = (showTicks: boolean) => (
    <div className="space-y-1.5">
      <div className="relative pt-1 pb-1">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#ECEAE3]">
          <div className="h-full bg-[#3B9AE1]/55" style={{ width: '25%' }} />
          <div className="h-full bg-[#2F7D63]/75" style={{ width: '32.14%' }} />
          <div className="h-full bg-[#E5A13B]/65" style={{ width: '14.29%' }} />
          <div className="h-full bg-[#E5A13B]/90" style={{ width: '28.57%' }} />
        </div>

        {/* Target BMI hollow marker */}
        <div
          title={`${t.bmi.targetLabel}: ${targetBmi.toFixed(1)}`}
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full border-2 border-[#1E2421] bg-white shadow-2xs transition-all duration-500"
          style={{ left: `${targetPct}%` }}
        />

        {/* Current BMI solid marker */}
        <div
          title={`${t.bmi.currentLabel}: ${currentBmi.toFixed(1)}`}
          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-full border-2 border-white shadow-sm transition-all duration-500 ${currentStyle.dot}`}
          style={{ left: `${currentPct}%` }}
        />
      </div>

      {showTicks ? (
        <div className="relative h-3.5 text-[10px] font-semibold text-[#7C8782] tabular-nums">
          <span className="absolute left-0">15</span>
          <span className="absolute -translate-x-1/2" style={{ left: '25%' }}>
            18.5
          </span>
          <span className="absolute -translate-x-1/2 text-[#2F7D63]" style={{ left: '57.14%' }}>
            23
          </span>
          <span className="absolute -translate-x-1/2" style={{ left: '71.43%' }}>
            25
          </span>
          <span className="absolute right-0">29+</span>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="relative h-3.5 text-[9.5px] font-semibold text-[#7C8782] tabular-nums">
            <span className="absolute -translate-x-1/2" style={{ left: '25%' }}>
              18.5
            </span>
            <span className="absolute -translate-x-1/2 text-[#2F7D63]" style={{ left: '57.14%' }}>
              23
            </span>
            <span className="absolute -translate-x-1/2 text-[#B7791F]" style={{ left: '71.43%' }}>
              25
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[10px] font-medium text-[#6C7772]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#3B9AE1]/75" />
              {t.bmi.legendUnderweight}
            </span>
            <span className="inline-flex items-center gap-1 text-[#225E4A] font-semibold">
              <span className="h-2 w-2 rounded-full bg-[#2F7D63]/85" />
              {t.bmi.legendHealthy}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#E5A13B]/85" />
              {t.bmi.legendAbove}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  if (variant === 'compact') {
    return (
      <section
        id="dashboard-bmi-card"
        aria-label={t.bmi.title}
        className="rounded-2xl border border-[#ECEAE3] bg-white px-4 py-3 shadow-[0_4px_14px_-10px_rgba(30,36,33,0.08)] space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="h-3.5 w-3.5 shrink-0 text-[#2F7D63]" />
            <span className="text-xs font-bold text-[#1E2421] tabular-nums">
              BMI {currentBmi.toFixed(1)}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${currentStyle.pill}`}
            >
              {t.bmi.categories[currentCategory]}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-semibold tabular-nums text-[#5F6B66]">
            <ArrowRight className="h-3 w-3 text-[#8E9893]" />
            <span>
              {t.bmi.targetLabel.replace('BMI ', '')}:{' '}
              <strong className={targetStyle.text}>{targetBmi.toFixed(1)}</strong>
            </span>
          </div>
        </div>

        {renderZoneBar(false)}
      </section>
    );
  }

  return (
    <section
      aria-label={t.bmi.title}
      className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-[0_6px_20px_-12px_rgba(30,36,33,0.10)] space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E2421]">
          <Activity className="h-4 w-4 shrink-0 text-[#2F7D63]" />
          <span>{t.bmi.title}</span>
        </div>
        <span className="rounded-full bg-[#FAF9F6] border border-[#ECEAE3] px-2.5 py-0.5 text-[11px] font-semibold text-[#5F6B66] tabular-nums">
          {heightCm} {t.bmi.heightUnit}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-[#F0EFE9] bg-[#FAF9F6] p-3">
          <div className="text-[11px] font-semibold text-[#5F6B66]">{t.bmi.currentLabel}</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-[#1E2421] tabular-nums">
              {currentBmi.toFixed(1)}
            </span>
            <span className="text-[11px] font-medium text-[#7C8782] tabular-nums">
              ({currentWeightKg.toFixed(1)} kg)
            </span>
          </div>
          <span
            className={`mt-1.5 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${currentStyle.pill}`}
          >
            {t.bmi.categories[currentCategory]}
          </span>
        </div>

        <div className="rounded-2xl border border-[#F0EFE9] bg-[#FAF9F6] p-3">
          <div className="text-[11px] font-semibold text-[#5F6B66]">{t.bmi.targetLabel}</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-[#1E2421] tabular-nums">
              {targetBmi.toFixed(1)}
            </span>
            <span className="text-[11px] font-medium text-[#7C8782] tabular-nums">
              ({targetWeightKg.toFixed(1)} kg)
            </span>
          </div>
          <span
            className={`mt-1.5 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${targetStyle.pill}`}
          >
            {t.bmi.categories[targetCategory]}
          </span>
        </div>
      </div>

      {renderZoneBar(true)}

      <p className="text-xs leading-relaxed text-[#5F6B66]">{gentleNote}</p>
    </section>
  );
};
