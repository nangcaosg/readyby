import React, { useMemo, useState } from 'react';
import { Droplets, Flame, Leaf, Plus, Scale, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useReadyBy } from '../../context/ReadyByContext';
import { localizeSeedText } from '../../data/mockSeed';
import { formatDisplayDate, formatNumber, formatShortAxisDate } from '../../utils/formatters';
import { BmiIndicatorCard } from '../shared/BmiIndicatorCard';
import { HydrationChallengeCard } from '../shared/HydrationChallengeCard';
import { RewardsCollectionCard } from './RewardsCollectionCard';
import { WeightLogModal } from './WeightLogModal';

type WeeklyMetric = 'kcal' | 'protein' | 'fiber';

export const InsightsScreen: React.FC = () => {
  const { last7Summaries, weightLogs, activeGoal, db, locale, t } = useReadyBy();
  const [metric, setMetric] = useState<WeeklyMetric>('kcal');
  const [weightModalOpen, setWeightModalOpen] = useState(false);

  const shortDayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
        weekday: 'short',
      }),
    [locale]
  );

  const metricConfig = {
    kcal: {
      unit: 'kcal',
      target: activeGoal.daily_kcal_target,
      label: t.insights.tabKcal,
    },
    protein: {
      unit: 'g',
      target: activeGoal.daily_protein_g ?? 95,
      label: t.insights.tabProtein,
    },
    fiber: {
      unit: 'g',
      target: activeGoal.daily_fiber_g ?? 25,
      label: t.insights.tabFiber,
    },
  }[metric];

  const barData = useMemo(
    () =>
      last7Summaries.map((s, idx) => {
        const d = new Date(`${s.summary_date}T00:00:00`);
        const isToday = idx === last7Summaries.length - 1;
        const value =
          metric === 'kcal'
            ? s.total_kcal
            : metric === 'protein'
              ? s.protein_g
              : s.fiber_g;
        return {
          day: isToday ? t.common.today : shortDayFormatter.format(d),
          dateLabel: formatShortAxisDate(s.summary_date, locale),
          value,
          target: metricConfig.target,
          isToday,
        };
      }),
    [last7Summaries, locale, metric, metricConfig.target, shortDayFormatter, t.common.today]
  );

  // Build weight chart series distinguishing morning fasted vs non-fasted reference weigh-ins
  const weightChartData = useMemo(() => {
    const sorted = [...weightLogs].sort((a, b) => a.logged_date.localeCompare(b.logged_date));
    return sorted.map((w) => ({
      id: w.id,
      date: formatShortAxisDate(w.logged_date, locale),
      rawDate: w.logged_date,
      fasted: w.is_morning_fasted ? w.weight_kg : null,
      nonFasted: !w.is_morning_fasted ? w.weight_kg : null,
      note: localizeSeedText(w.note, locale),
      isFasted: w.is_morning_fasted,
    }));
  }, [locale, weightLogs]);

  const weightDomain = useMemo(() => {
    const vals = weightLogs.map((w) => w.weight_kg);
    if (activeGoal.target_weight_kg) vals.push(activeGoal.target_weight_kg);
    if (vals.length === 0) return [44, 49];
    const min = Math.floor((Math.min(...vals) - 0.6) * 2) / 2;
    const max = Math.ceil((Math.max(...vals) + 0.6) * 2) / 2;
    return [min, max];
  }, [activeGoal.target_weight_kg, weightLogs]);

  // Nutrition Quality KPIs
  const qualityStats = useMemo(() => {
    // Hydration streak counting backwards (completed past days + today if completed)
    let streak = 0;
    for (let i = last7Summaries.length - 1; i >= 0; i--) {
      const s = last7Summaries[i];
      const isToday = i === last7Summaries.length - 1;
      if (s.water_logged_ml >= s.water_target_ml) {
        streak += 1;
      } else if (isToday) {
        // Don't break active streak just because today isn't over yet
        continue;
      } else {
        break;
      }
    }

    const veggieDays = last7Summaries.filter((s) => s.avg_veggie_score !== null);
    const avgVeggie =
      veggieDays.length > 0
        ? (
            veggieDays.reduce((sum, s) => sum + (s.avg_veggie_score ?? 0), 0) /
            veggieDays.length
          ).toFixed(1)
        : '3.5';

    const proteinTarget = (activeGoal.daily_protein_g ?? 95) * 0.85;
    const pastSix = last7Summaries.slice(0, 6);
    const proteinHitDays = pastSix.filter((s) => s.protein_g >= proteinTarget).length;
    const proteinPct = Math.round((proteinHitDays / Math.max(1, pastSix.length)) * 100);

    const savoryMealCount = db.meals.filter((m) => m.high_sodium || m.high_sugar).length;

    return {
      streak: Math.max(1, streak),
      avgVeggie,
      proteinPct,
      savoryMealCount,
    };
  }, [activeGoal.daily_protein_g, db.meals, last7Summaries]);

  const recentWeights = useMemo(
    () =>
      [...weightLogs]
        .sort(
          (a, b) =>
            b.logged_date.localeCompare(a.logged_date) ||
            b.created_at.localeCompare(a.created_at)
        )
        .slice(0, 4),
    [weightLogs]
  );

  return (
    <div className="space-y-4 animate-fade-up">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1E2421]">
          {t.insights.title}
        </h1>
        <p className="mt-0.5 text-xs font-medium text-[#5F6B66]">
          {t.insights.subtitle}
        </p>
      </div>

      {/* 1. Badges & Rewards Collection (Top of Insights) */}
      <RewardsCollectionCard />

      {/* 2. Interactive 7-Day Nutrition Bar Chart */}
      <section className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-[0_6px_20px_-12px_rgba(30,36,33,0.10)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#1E2421] truncate">
            {t.insights.weeklyChartTitle}
          </h2>
          <div className="flex shrink-0 items-center rounded-full bg-[#FAF9F6] border border-[#ECEAE3] p-0.5">
            {(['kcal', 'protein', 'fiber'] as WeeklyMetric[]).map((tab) => (
              <button
                key={tab}
                id={`insights-metric-${tab}`}
                type="button"
                onClick={() => setMetric(tab)}
                className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                  metric === tab
                    ? 'bg-[#2F7D63] text-white shadow-2xs'
                    : 'text-[#5F6B66] hover:text-[#1E2421]'
                }`}
              >
                {tab === 'kcal'
                  ? t.insights.tabKcal
                  : tab === 'protein'
                    ? t.insights.tabProtein
                    : t.insights.tabFiber}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-1 flex items-center justify-between text-[11px] text-[#5F6B66]">
          <span>
            {t.insights.targetLine}:{' '}
            <strong className="text-[#2F7D63] tabular-nums">
              {formatNumber(metricConfig.target, locale)} {metricConfig.unit}
            </strong>
          </span>
          {metric === 'kcal' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full bg-[#2F7D63]" />
              <span>{locale === 'vi' ? 'Đúng nhịp (±8%)' : 'On pace (±8%)'}</span>
              <span className="ml-1 inline-block h-2 w-2 rounded-full bg-[#E5A13B]" />
              <span>{locale === 'vi' ? 'Linh hoạt' : 'Flex'}</span>
            </span>
          )}
        </div>

        <div className="mt-3 h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0EFE9" />
              <XAxis
                dataKey="day"
                interval={0}
                axisLine={false}
                tickLine={false}
                tickMargin={6}
                tick={{ fill: '#5F6B66', fontSize: 10, fontWeight: 500 }}
              />
              <YAxis
                width={38}
                axisLine={false}
                tickLine={false}
                tickMargin={4}
                tickFormatter={(v: number) => formatNumber(v, locale)}
                tick={{ fill: '#8E9893', fontSize: 10 }}
              />
              <Tooltip
                cursor={{ fill: 'rgba(47, 125, 99, 0.06)' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#ECEAE3',
                  borderRadius: '14px',
                  fontSize: '12px',
                  boxShadow: '0 8px 24px -8px rgba(30,36,33,0.16)',
                }}
                formatter={(val) => [
                  `${formatNumber(Number(val ?? 0), locale)} ${metricConfig.unit}`,
                  metricConfig.label,
                ]}
              />
              <ReferenceLine
                y={metricConfig.target}
                stroke="#2F7D63"
                strokeDasharray="4 4"
                strokeOpacity={0.65}
              />
              <Bar dataKey="value" radius={[8, 8, 2, 2]} maxBarSize={28}>
                {barData.map((entry, idx) => {
                  // Calm ±8% on-pace tolerance so slight variations stay sage green
                  const isSoftFlex =
                    metric === 'kcal' && entry.value > metricConfig.target * 1.08;
                  const fill = isSoftFlex
                    ? '#E5A13B'
                    : entry.isToday
                      ? '#2F7D63'
                      : metric === 'protein'
                        ? '#3B9AE1'
                        : '#5AA48A';
                  return <Cell key={idx} fill={fill} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 2. Morning Fasted Weight Trend Chart */}
      <section className="rounded-[24px] border border-[#ECEAE3] bg-white p-4 shadow-[0_6px_20px_-12px_rgba(30,36,33,0.10)]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#1E2421]">{t.insights.weightTitle}</h2>
            <p className="mt-0.5 text-[11px] leading-snug text-[#5F6B66]">
              {t.insights.weightSubtitle}
            </p>
          </div>
          <button
            id="insights-log-weight-btn"
            type="button"
            onClick={() => setWeightModalOpen(true)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#2F7D63] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#225E4A] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {locale === 'vi' ? 'Ghi cân' : 'Log'}
          </button>
        </div>

        {/* Chart Legend */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold text-[#5F6B66]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2F7D63]" />
            {t.insights.morningFastedLegend}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-[#E5A13B] bg-white" />
            {t.insights.nonFastedLegend}
          </span>
        </div>

        <div className="mt-3 h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={weightChartData}
              margin={{ top: 10, right: 12, left: 2, bottom: 6 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0EFE9" />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tickMargin={8}
                padding={{ left: 14, right: 12 }}
                tick={{ fill: '#5F6B66', fontSize: 10 }}
              />
              <YAxis
                width={32}
                domain={weightDomain}
                axisLine={false}
                tickLine={false}
                tickMargin={6}
                tick={{ fill: '#8E9893', fontSize: 10 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#ECEAE3',
                  borderRadius: '14px',
                  fontSize: '12px',
                  boxShadow: '0 8px 24px -8px rgba(30,36,33,0.16)',
                }}
                formatter={(val, name) => [
                  `${val ?? 0} kg`,
                  name === 'fasted'
                    ? t.insights.morningFastedLegend
                    : t.insights.nonFastedLegend,
                ]}
              />
              {activeGoal.target_weight_kg && (
                <ReferenceLine
                  y={activeGoal.target_weight_kg}
                  stroke="#3B9AE1"
                  strokeDasharray="4 4"
                  label={{
                    value: `${t.insights.goalLine} ${activeGoal.target_weight_kg}kg`,
                    position: 'insideBottomRight',
                    fill: '#237BC0',
                    fontSize: 10,
                    fontWeight: 600,
                  }}
                />
              )}
              <Line
                type="monotone"
                dataKey="fasted"
                connectNulls
                stroke="#2F7D63"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#2F7D63', stroke: '#FFFFFF', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="nonFasted"
                stroke="transparent"
                dot={{ r: 4.5, fill: '#FFFFFF', stroke: '#E5A13B', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#FDF5E6', stroke: '#E5A13B', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Weigh-ins Compact List */}
        <div className="mt-3 space-y-1.5 border-t border-[#F2F0E9] pt-3">
          {recentWeights.map((w) => (
            <div
              key={w.id}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Scale className="h-3.5 w-3.5 shrink-0 text-[#7C8782]" />
                <span className="font-semibold tabular-nums text-[#1E2421]">
                  {w.weight_kg.toFixed(1)} kg
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    w.is_morning_fasted
                      ? 'bg-[#EAF4F0] text-[#225E4A]'
                      : 'bg-[#FDF5E6] text-[#9A6518]'
                  }`}
                >
                  {w.is_morning_fasted
                    ? locale === 'vi'
                      ? 'Sáng bụng rỗng'
                      : 'Fasted'
                    : locale === 'vi'
                      ? 'Tham khảo'
                      : 'Reference'}
                </span>
              </div>
              <span className="text-[11px] text-[#7C8782] tabular-nums">
                {formatDisplayDate(w.logged_date, locale)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Weekly Nutrition Quality Summary Cards (Unified KPI Typography) */}
      <section className="space-y-2.5">
        <h2 className="px-0.5 text-sm font-bold text-[#1E2421]">
          {t.insights.qualityTitle}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {/* Hydration Streak */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#3B9AE1]/20 bg-gradient-to-br from-white to-[#F0F8FE] p-3.5 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#237BC0]">
              <Droplets className="h-4 w-4 shrink-0 text-[#3B9AE1]" />
              <span className="leading-snug">{t.insights.hydrationStreak}</span>
            </div>
            <div className="mt-2 text-lg font-bold text-[#1E2421] tabular-nums leading-tight">
              {t.insights.streakDays(qualityStats.streak)}
            </div>
          </div>

          {/* Average Veggie Score */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#2F7D63]/20 bg-gradient-to-br from-white to-[#EFF7F3] p-3.5 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#225E4A]">
              <Leaf className="h-4 w-4 shrink-0 text-[#2F7D63]" />
              <span className="leading-snug">{t.insights.avgVeggie}</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1 tabular-nums leading-tight">
              <span className="text-lg font-bold text-[#1E2421]">
                {qualityStats.avgVeggie}
              </span>
              <span className="text-xs font-semibold text-[#5F6B66]">/ 5.0</span>
            </div>
          </div>

          {/* Protein Consistency */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#ECEAE3] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5F6B66]">
              <Flame className="h-4 w-4 shrink-0 text-[#2F7D63]" />
              <span className="leading-snug">{t.insights.proteinConsistency}</span>
            </div>
            <div className="mt-2 text-lg font-bold text-[#1E2421] tabular-nums leading-tight">
              {qualityStats.proteinPct}%
            </div>
          </div>

          {/* Sodium / Sugar Balance — matched KPI typography */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E5A13B]/25 bg-[#FDF5E6]/65 p-3.5 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8A5A12]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#E5A13B]" />
              <span className="leading-snug">{t.insights.sodiumSugarNote}</span>
            </div>
            <div className="mt-2">
              <div className="text-lg font-bold text-[#1E2421] tabular-nums leading-tight">
                {t.insights.sodiumSugarCount(qualityStats.savoryMealCount)}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#8A5A12]">
                {t.insights.sodiumSugarStatus(qualityStats.savoryMealCount)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Live BMI Indicator (Current vs Target) */}
      <BmiIndicatorCard variant="full" />

      {/* 6. Optional 7-Day Hydration Challenge */}
      <HydrationChallengeCard />

      <WeightLogModal open={weightModalOpen} onClose={() => setWeightModalOpen(false)} />
    </div>
  );
};
