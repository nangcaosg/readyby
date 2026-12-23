import React from 'react';
import { CalendarDays, Sparkles, TrendingDown } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { localizeSeedText } from '../../data/mockSeed';
import { computeEventPace } from '../../services/nutritionEngine';

export const EventCountdownCard: React.FC = () => {
  const { activeGoal, weightLogs, todayISO, locale, t, setActiveTab } = useReadyBy();
  const pace = computeEventPace(activeGoal, weightLogs, todayISO);
  const localizedTitle = localizeSeedText(activeGoal.title, locale);

  const paceLabel =
    pace.paceStatus === 'ahead'
      ? t.dashboard.paceAhead(pace.aheadDays)
      : pace.paceStatus === 'on_track'
        ? t.dashboard.paceOnTrack
        : t.dashboard.paceGentle;

  const paceStyles =
    pace.paceStatus === 'gentle'
      ? 'bg-[#FDF5E6] text-[#9A6518] border-[#E5A13B]/30'
      : 'bg-[#EAF4F0] text-[#225E4A] border-[#2F7D63]/20';

  const startW = activeGoal.start_weight_kg ?? pace.currentWeightKg;
  const targetW = activeGoal.target_weight_kg ?? pace.currentWeightKg;

  const formattedDate = new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${activeGoal.target_date}T00:00:00`));

  return (
    <section
      aria-label="Event Countdown Timeline"
      onClick={() => setActiveTab('profile')}
      className="group relative overflow-hidden rounded-[24px] border border-[#2F7D63]/18 bg-gradient-to-br from-[#FFFFFF] via-[#FFFFFF] to-[#EFF7F3] p-4 shadow-[0_6px_20px_-10px_rgba(30,36,33,0.10)] transition-shadow hover:shadow-[0_10px_26px_-10px_rgba(47,125,99,0.18)] cursor-pointer"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2F7D63]">
            <CalendarDays className="h-3.5 w-3.5" />
            <span>
              {pace.daysLeft > 0 ? t.dashboard.daysLeft(pace.daysLeft) : t.dashboard.eventReached}
            </span>
          </div>
          <h1 className="mt-0.5 text-lg font-bold tracking-tight text-[#1E2421]">
            {localizedTitle}
          </h1>
          <div className="mt-0.5 text-[11px] font-medium text-[#5F6B66] tabular-nums">
            {formattedDate} · {t.goals[activeGoal.goal_type]}
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${paceStyles}`}
        >
          <Sparkles className="h-3 w-3" />
          {paceLabel}
        </span>
      </div>

      {/* Weight Progress Track */}
      <div className="mt-3.5">
        <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
          <span className="text-[#5F6B66]">{startW.toFixed(1)} kg</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[#1E2421] shadow-2xs border border-[#ECEAE3]">
            <TrendingDown className="h-3 w-3 text-[#2F7D63]" />
            {t.dashboard.currentWeight}:{' '}
            <strong className="text-[#2F7D63]">{pace.currentWeightKg.toFixed(1)} kg</strong>
          </span>
          <span className="text-[#2F7D63]">{targetW.toFixed(1)} kg</span>
        </div>

        <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E8ECE9]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#2F7D63] to-[#47A585] transition-all duration-500"
            style={{ width: `${Math.max(8, pace.progressPct)}%` }}
          />
        </div>
      </div>
    </section>
  );
};
