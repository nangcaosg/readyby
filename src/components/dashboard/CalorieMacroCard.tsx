import React from 'react';
import { useReadyBy } from '../../context/ReadyByContext';
import { formatNumber } from '../../utils/formatters';

export const CalorieMacroCard: React.FC = () => {
  const { activeGoal, todaySummary, locale, t } = useReadyBy();

  const targetKcal = Math.max(800, activeGoal.daily_kcal_target);
  const consumedKcal = todaySummary.total_kcal;
  const remainingKcal = targetKcal - consumedKcal;
  const isFlexibleOver = remainingKcal < 0;

  const pct = Math.min(1, consumedKcal / targetKcal);
  const radius = 61;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct);

  // Calm sage normally, warm amber if gently over — NEVER harsh red
  const ringColor = isFlexibleOver ? '#E5A13B' : '#2F7D63';
  const ringTrack = isFlexibleOver ? '#FBF0DC' : '#E9F2EE';

  const macros = [
    {
      key: 'protein',
      label: t.macros.protein,
      current: todaySummary.protein_g,
      target: activeGoal.daily_protein_g ?? 95,
      barColor: '#2F7D63',
      trackColor: '#EAF4F0',
    },
    {
      key: 'carbs',
      label: t.macros.carbs,
      current: todaySummary.carbs_g,
      target: activeGoal.daily_carbs_g ?? 150,
      barColor: '#3B9AE1',
      trackColor: '#EBF5FD',
    },
    {
      key: 'fat',
      label: t.macros.fat,
      current: todaySummary.fat_g,
      target: activeGoal.daily_fat_g ?? 48,
      barColor: '#E5A13B',
      trackColor: '#FDF5E6',
    },
    {
      key: 'fiber',
      label: t.macros.fiber,
      current: todaySummary.fiber_g,
      target: activeGoal.daily_fiber_g ?? 25,
      barColor: '#56A87D',
      trackColor: '#EDF6F1',
    },
  ];

  const numFmt = (n: number) => formatNumber(n, locale);

  return (
    <section
      aria-label="Daily Calories and Macros"
      className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-[0_6px_20px_-12px_rgba(30,36,33,0.10)]"
    >
      <div className="flex items-center gap-3.5">
        {/* SVG Calorie Ring */}
        <div className="relative flex h-[144px] w-[144px] shrink-0 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 144 144">
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke={ringTrack}
              strokeWidth="10"
            />
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
            <span className="text-[9.5px] font-semibold uppercase tracking-wide text-[#5F6B66] leading-tight">
              {isFlexibleOver
                ? locale === 'vi'
                  ? 'Linh hoạt'
                  : 'Gentle flex'
                : locale === 'vi'
                  ? 'Còn lại'
                  : 'Remaining'}
            </span>
            <span
              className={`mt-1 text-[23px] font-bold leading-none tabular-nums ${
                isFlexibleOver ? 'text-[#B7791F]' : 'text-[#1E2421]'
              }`}
            >
              {isFlexibleOver ? `+${numFmt(Math.abs(remainingKcal))}` : numFmt(remainingKcal)}
            </span>
            <span className="mt-1 text-[10px] font-medium text-[#7C8782] tabular-nums leading-tight">
              {numFmt(consumedKcal)} / {numFmt(targetKcal)}
            </span>
            <span className="text-[9px] font-semibold text-[#8E9893] leading-none mt-0.5">
              kcal
            </span>
          </div>
        </div>

        {/* 4 Slim Macro Progress Bars */}
        <div className="flex-1 space-y-2.5">
          {macros.map((m) => {
            const fillPct = Math.min(100, Math.round((m.current / Math.max(1, m.target)) * 100));
            return (
              <div key={m.key}>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-[#1E2421]">{m.label}</span>
                  <span className="text-[11px] font-semibold tabular-nums text-[#5F6B66]">
                    <span className="text-[#1E2421]">{m.current}</span> / {m.target}g
                  </span>
                </div>
                <div
                  className="mt-1 h-2 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: m.trackColor }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(m.current > 0 ? 5 : 0, fillPct)}%`,
                      backgroundColor: m.barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
