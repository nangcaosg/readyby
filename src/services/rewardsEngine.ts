import type {
  CountdownGoal,
  DailySummary,
  HydrationLog,
  Meal,
  Profile,
  WeightLog,
} from '../types/database';

export type RewardBadgeId =
  | 'sugar_free_7'
  | 'sugar_free_14'
  | 'hydration_streak_5'
  | 'hydration_master_14'
  | 'goal_reached_1'
  | 'goal_reached_2'
  | 'green_plate_3'
  | 'precision_starter';

export type RewardAccent = 'sage' | 'sky' | 'amber';

export interface RewardBadgeState {
  id: RewardBadgeId;
  accent: RewardAccent;
  current: number;
  target: number;
  unlocked: boolean;
  unlockedAt: string | null;
  progressPct: number;
}

export interface RewardsOverview {
  badges: RewardBadgeState[];
  unlockedCount: number;
  totalCount: number;
  nextUp: RewardBadgeState | null;
}

export interface ComputeRewardsInput {
  profile: Profile;
  activeGoal: CountdownGoal;
  allGoals: CountdownGoal[];
  last7Summaries: DailySummary[];
  allSummaries: DailySummary[];
  meals: Meal[];
  hydrationLogs: HydrationLog[];
  weightLogs: WeightLog[];
  todayISO: string;
}

/**
 * Computes all 8 collectible milestone tokens dynamically from the user's
 * actual logged meals, hydration logs, daily summaries, weight logs, and hand calibration.
 */
export function computeRewardsOverview(input: ComputeRewardsInput): RewardsOverview {
  const {
    profile,
    activeGoal,
    allGoals,
    allSummaries,
    meals,
    hydrationLogs,
    weightLogs,
    todayISO,
  } = input;

  // Sort all summaries chronologically (oldest -> newest)
  const sortedSummaries = [...allSummaries].sort((a, b) =>
    a.summary_date.localeCompare(b.summary_date)
  );

  // 1 & 2. Consecutive Sugar-Free Days (no high_sugar meal and no milk_tea drink)
  const sugaryDates = new Set<string>();
  meals.forEach((m) => {
    if (m.high_sugar) sugaryDates.add(m.meal_date);
  });
  hydrationLogs.forEach((h) => {
    if (h.drink_type === 'milk_tea') sugaryDates.add(h.logged_date);
  });

  let sugarFreeStreak = 0;
  let sugarFree7UnlockedAt: string | null = null;
  let sugarFree14UnlockedAt: string | null = null;

  let runningSugarFree = 0;
  for (const s of sortedSummaries) {
    const isToday = s.summary_date === todayISO;
    const hasActivity = s.total_kcal > 0 || s.water_logged_ml > 0;
    if (!hasActivity && isToday) continue;

    if (!sugaryDates.has(s.summary_date) && hasActivity) {
      runningSugarFree += 1;
      if (runningSugarFree === 7 && !sugarFree7UnlockedAt) {
        sugarFree7UnlockedAt = s.summary_date;
      }
      if (runningSugarFree === 14 && !sugarFree14UnlockedAt) {
        sugarFree14UnlockedAt = s.summary_date;
      }
    } else if (sugaryDates.has(s.summary_date)) {
      runningSugarFree = 0;
    }
  }
  sugarFreeStreak = runningSugarFree;

  // 3 & 4. Consecutive Hydration Streak Days (water_logged_ml >= water_target_ml)
  let currentHydrationStreak = 0;
  let bestHydrationStreak = 0;
  let hydration5UnlockedAt: string | null = null;
  let hydration14UnlockedAt: string | null = null;

  let runningHydration = 0;
  for (const s of sortedSummaries) {
    const isToday = s.summary_date === todayISO;
    const met = s.water_logged_ml >= Math.max(500, s.water_target_ml);
    if (met) {
      runningHydration += 1;
      if (runningHydration > bestHydrationStreak) {
        bestHydrationStreak = runningHydration;
      }
      if (runningHydration === 5 && !hydration5UnlockedAt) {
        hydration5UnlockedAt = s.summary_date;
      }
      if (runningHydration === 14 && !hydration14UnlockedAt) {
        hydration14UnlockedAt = s.summary_date;
      }
    } else if (!isToday) {
      runningHydration = 0;
    }
  }
  currentHydrationStreak = Math.max(runningHydration, bestHydrationStreak);

  // 5 & 6. Goal Reached Milestones (hit target weight 1 time / 2 times)
  // Counts distinct target-weight hits across active & past goals (morning fasted logs <= target_weight_kg)
  const targetWeight = activeGoal.target_weight_kg;
  const sortedFastedWeights = [...weightLogs]
    .filter((w) => w.is_morning_fasted)
    .sort((a, b) => a.logged_date.localeCompare(b.logged_date));

  const hitDates: string[] = [];
  if (typeof targetWeight === 'number' && targetWeight > 0) {
    for (const w of sortedFastedWeights) {
      if (w.weight_kg <= targetWeight) {
        if (!hitDates.includes(w.logged_date)) {
          hitDates.push(w.logged_date);
        }
      }
    }
  }
  // Also count any completed historical goals beyond current active goal
  const archivedCompletedGoals = allGoals.filter(
    (g) => !g.is_active && typeof g.target_weight_kg === 'number'
  ).length;
  const totalGoalHits = hitDates.length + archivedCompletedGoals;
  const goal1UnlockedAt = hitDates[0] ?? null;
  const goal2UnlockedAt = hitDates[1] ?? null;

  // 7. Green Plate Trio (3 days with avg_veggie_score >= 4)
  const greenDays = sortedSummaries.filter(
    (s) => s.avg_veggie_score !== null && s.avg_veggie_score >= 4.0
  );
  const greenCount = greenDays.length;
  const green3UnlockedAt = greenDays[2]?.summary_date ?? null;

  // 8. Precision Starter (completed One-Time Hand Calibration)
  const isCalibrated = Boolean(profile.fist_width_mm && profile.fist_length_mm);

  const makeBadge = (
    id: RewardBadgeId,
    accent: RewardAccent,
    rawCurrent: number,
    target: number,
    unlockedAt: string | null
  ): RewardBadgeState => {
    const clamped = Math.max(0, Math.min(target, rawCurrent));
    const unlocked = rawCurrent >= target;
    return {
      id,
      accent,
      current: clamped,
      target,
      unlocked,
      unlockedAt: unlocked ? unlockedAt ?? todayISO : null,
      progressPct: Math.round((clamped / Math.max(1, target)) * 100),
    };
  };

  const badges: RewardBadgeState[] = [
    makeBadge('sugar_free_7', 'sage', sugarFreeStreak, 7, sugarFree7UnlockedAt),
    makeBadge('sugar_free_14', 'sage', sugarFreeStreak, 14, sugarFree14UnlockedAt),
    makeBadge('hydration_streak_5', 'sky', currentHydrationStreak, 5, hydration5UnlockedAt),
    makeBadge('hydration_master_14', 'sky', currentHydrationStreak, 14, hydration14UnlockedAt),
    makeBadge('goal_reached_1', 'amber', totalGoalHits, 1, goal1UnlockedAt),
    makeBadge('goal_reached_2', 'amber', totalGoalHits, 2, goal2UnlockedAt),
    makeBadge('green_plate_3', 'sage', greenCount, 3, green3UnlockedAt),
    makeBadge(
      'precision_starter',
      'sage',
      isCalibrated ? 1 : 0,
      1,
      isCalibrated ? profile.calibrated_at ?? todayISO : null
    ),
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  // Pick closest locked reward (highest progressPct, tie-break by smaller remaining gap)
  const locked = badges.filter((b) => !b.unlocked);
  const nextUp =
    locked.length > 0
      ? [...locked].sort((a, b) => {
          if (b.progressPct !== a.progressPct) return b.progressPct - a.progressPct;
          const remA = a.target - a.current;
          const remB = b.target - b.current;
          return remA - remB;
        })[0]
      : null;

  return {
    badges,
    unlockedCount,
    totalCount: badges.length,
    nextUp,
  };
}
