import React, { useMemo } from 'react';
import { Award, Check } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import type { HydrationChallengeType } from '../../types/database';

export const HydrationChallengeCard: React.FC = () => {
  const {
    db,
    last7Summaries,
    setHydrationChallengeType,
    toggleChallengeCheckin,
    locale,
    t,
  } = useReadyBy();

  const challengeType = db.client_meta.hydration_challenge_type;
  const manualCheckins = db.client_meta.hydration_challenge_checkins;

  const shortDayFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
        weekday: 'narrow',
      }),
    [locale]
  );

  const days = useMemo(() => {
    return last7Summaries.map((summary, idx) => {
      const dateISO = summary.summary_date;
      const d = new Date(`${dateISO}T00:00:00`);
      const isToday = idx === last7Summaries.length - 1;

      const autoHydrationMet = summary.water_logged_ml >= summary.water_target_ml;
      const hadSugaryDrink =
        db.hydration_logs.some(
          (h) => h.logged_date === dateISO && h.drink_type === 'milk_tea'
        ) ||
        db.meals.some((m) => m.meal_date === dateISO && m.high_sugar);
      const autoNoSugarMet = !hadSugaryDrink && (!isToday || summary.water_logged_ml > 0);

      const baseCompleted =
        challengeType === 'hydration_streak' ? autoHydrationMet : autoNoSugarMet;

      // Manual tap toggles the day's status relative to its automatic baseline
      const isToggled = manualCheckins.includes(dateISO);
      const completed = isToggled ? !baseCompleted : baseCompleted;

      return {
        dateISO,
        label: isToday ? (locale === 'vi' ? 'Nay' : 'Now') : shortDayFmt.format(d),
        completed,
        isToday,
      };
    });
  }, [
    challengeType,
    db.hydration_logs,
    db.meals,
    last7Summaries,
    locale,
    manualCheckins,
    shortDayFmt,
  ]);

  const completedCount = days.filter((d) => d.completed).length;

  const modes: Array<{ id: HydrationChallengeType; label: string }> = [
    { id: 'off', label: t.hydrationUpgrade.challengeOff },
    { id: 'hydration_streak', label: t.hydrationUpgrade.challengeStreak },
    { id: 'no_sugary_drinks', label: t.hydrationUpgrade.challengeNoSugar },
  ];

  return (
    <section
      id="hydration-challenge-card"
      aria-label={t.hydrationUpgrade.challengeTitle}
      className="rounded-[24px] border border-[#3B9AE1]/20 bg-gradient-to-br from-white via-white to-[#F2F9FE] p-4 shadow-[0_6px_20px_-12px_rgba(30,36,33,0.10)] space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E2421]">
            <Award className="h-4 w-4 shrink-0 text-[#2F7D63]" />
            <span>{t.hydrationUpgrade.challengeTitle}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#5F6B66]">
            {t.hydrationUpgrade.challengeSubtitle}
          </p>
        </div>

        {challengeType !== 'off' && (
          <span className="shrink-0 whitespace-nowrap rounded-full bg-[#EAF4F0] px-2.5 py-1 text-[10px] font-bold text-[#225E4A] tabular-nums">
            {completedCount} / 7
          </span>
        )}
      </div>

      {/* Challenge Mode Selector */}
      <div className="flex flex-wrap gap-1.5">
        {modes.map((m) => {
          const active = challengeType === m.id;
          return (
            <button
              key={m.id}
              id={`challenge-mode-${m.id}`}
              type="button"
              onClick={() => setHydrationChallengeType(m.id)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#2F7D63] text-white shadow-2xs'
                  : 'border border-[#E5E2D9] bg-white text-[#5F6B66] hover:text-[#1E2421]'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {challengeType === 'off' ? (
        <p className="rounded-xl bg-white/80 border border-[#ECEAE3] px-3 py-2.5 text-xs text-[#5F6B66]">
          {t.hydrationUpgrade.challengeOffPrompt}
        </p>
      ) : (
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-[#3D4742]">
            {challengeType === 'hydration_streak'
              ? t.hydrationUpgrade.challengeStreakDesc
              : t.hydrationUpgrade.challengeNoSugarDesc}
          </p>

          {/* 7 Interactive Daily Check-in Dots */}
          <div className="grid grid-cols-7 gap-1.5 rounded-2xl border border-[#E5EEF6] bg-white p-2.5">
            {days.map((day) => (
              <button
                key={day.dateISO}
                id={`challenge-dot-${day.dateISO}`}
                type="button"
                onClick={() => toggleChallengeCheckin(day.dateISO)}
                title={day.dateISO}
                aria-pressed={day.completed}
                className="flex flex-col items-center gap-1.5 py-0.5 cursor-pointer group"
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all group-active:scale-90 ${
                    day.completed
                      ? 'border-[#2F7D63] bg-[#2F7D63] text-white shadow-xs'
                      : day.isToday
                        ? 'border-[#3B9AE1] bg-[#EBF5FD]'
                        : 'border-[#E2DFD5] bg-[#FAF9F6]'
                  }`}
                >
                  {day.completed ? (
                    <Check className="h-4 w-4 stroke-[2.5]" />
                  ) : day.isToday ? (
                    <span className="h-2 w-2 rounded-full bg-[#3B9AE1]" />
                  ) : null}
                </span>
                <span
                  className={`text-[10px] font-semibold ${
                    day.isToday ? 'text-[#2F7D63]' : 'text-[#5F6B66]'
                  }`}
                >
                  {day.label}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#5F6B66]">
            <span className="font-semibold text-[#225E4A]">
              {t.hydrationUpgrade.challengeProgress(completedCount)}
            </span>
            <span className="text-[10px] text-[#7C8782]">
              {t.hydrationUpgrade.challengeTapHint}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
