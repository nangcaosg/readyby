import type {
  ActivityLevel,
  BiologicalSex,
  CountdownGoal,
  DailySummary,
  DrinkType,
  GoalType,
  HydrationLog,
  Locale,
  Meal,
  Profile,
  WeightLog,
} from '../types/database';

export const SAFE_WEIGHT_LOSS_KCAL_FLOOR = 1050;

export interface RecommendedTargets {
  bmr: number;
  tdee: number;
  daily_kcal_target: number;
  daily_protein_g: number;
  daily_carbs_g: number;
  daily_fat_g: number;
  daily_fiber_g: number;
}

export function deriveMacrosForKcal(kcal: number, goalType: GoalType) {
  const safeKcal = Math.max(SAFE_WEIGHT_LOSS_KCAL_FLOOR, Math.round(kcal));
  const proteinRatio = goalType === 'high_protein' ? 0.3 : 0.26;
  const fatRatio = 0.29;
  const carbsRatio = 1 - proteinRatio - fatRatio;

  return {
    daily_protein_g: Math.round((safeKcal * proteinRatio) / 4),
    daily_carbs_g: Math.round((safeKcal * carbsRatio) / 4),
    daily_fat_g: Math.round((safeKcal * fatRatio) / 9),
    daily_fiber_g: goalType === 'more_veggies' ? 30 : 25,
  };
}

export function calculateBmrTdee(params: {
  height_cm: number;
  weight_kg: number;
  birth_year?: number | null;
  biological_sex?: BiologicalSex | null;
  activity_level: ActivityLevel;
}): { bmr: number; tdee: number; age: number } {
  const currentYear = new Date().getFullYear();
  const hasValidBirthYear =
    typeof params.birth_year === 'number' &&
    Number.isFinite(params.birth_year) &&
    params.birth_year >= 1925 &&
    params.birth_year <= currentYear - 12;
  const age = hasValidBirthYear
    ? Math.max(16, Math.min(85, currentYear - (params.birth_year as number)))
    : 30;

  // Mifflin-St Jeor equation
  const base = 10 * params.weight_kg + 6.25 * params.height_cm - 5 * age;
  const sex = params.biological_sex ?? 'unspecified';
  const offset = sex === 'female' ? -161 : sex === 'male' ? 5 : -78;
  const bmr = Math.round(base + offset);

  const multipliers: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
  };
  const tdee = Math.round(bmr * multipliers[params.activity_level]);

  return { bmr, tdee, age };
}

export function calculateRecommendedTargets(params: {
  height_cm: number;
  weight_kg: number;
  birth_year?: number | null;
  biological_sex?: BiologicalSex | null;
  activity_level: ActivityLevel;
  goal_type: GoalType;
  target_weight_kg?: number | null;
  target_date?: string | null;
}): RecommendedTargets {
  const { bmr, tdee } = calculateBmrTdee({
    height_cm: params.height_cm,
    weight_kg: params.weight_kg,
    birth_year: params.birth_year,
    biological_sex: params.biological_sex,
    activity_level: params.activity_level,
  });

  let kcal = tdee;
  if (params.goal_type === 'weight_loss') {
    let deficit = 280;
    if (
      typeof params.target_weight_kg === 'number' &&
      params.target_weight_kg < params.weight_kg &&
      params.target_date
    ) {
      const todayISO = new Date().toISOString().slice(0, 10);
      const daysLeft = Math.max(7, daysBetweenISO(todayISO, params.target_date));
      const rawDailyDeficit = ((params.weight_kg - params.target_weight_kg) * 7700) / daysLeft;
      deficit = Math.max(150, Math.min(450, Math.round(rawDailyDeficit)));
    }
    kcal = Math.max(
      SAFE_WEIGHT_LOSS_KCAL_FLOOR,
      Math.round((tdee - deficit) / 10) * 10
    );
  } else if (params.goal_type === 'high_protein') {
    kcal = Math.max(
      SAFE_WEIGHT_LOSS_KCAL_FLOOR,
      Math.round((tdee - 80) / 10) * 10
    );
  } else {
    kcal = Math.max(
      SAFE_WEIGHT_LOSS_KCAL_FLOOR,
      Math.round((tdee - 100) / 10) * 10
    );
  }

  return {
    bmr,
    tdee,
    daily_kcal_target: kcal,
    ...deriveMacrosForKcal(kcal, params.goal_type),
  };
}

export interface EventPaceInfo {
  daysLeft: number;
  totalDays: number;
  elapsedDays: number;
  currentWeightKg: number;
  progressPct: number;
  paceStatus: 'ahead' | 'on_track' | 'gentle';
  aheadDays: number;
}

export function daysBetweenISO(fromISO: string, toISO: string): number {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = toISO.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / (1000 * 60 * 60 * 24));
}

export function getLatestMorningWeight(
  weightLogs: WeightLog[],
  fallbackWeight: number
): number {
  const fasted = weightLogs
    .filter((w) => w.is_morning_fasted)
    .sort((a, b) => b.logged_date.localeCompare(a.logged_date));
  if (fasted.length > 0) return Number(fasted[0].weight_kg);
  const all = [...weightLogs].sort((a, b) => b.logged_date.localeCompare(a.logged_date));
  return all.length > 0 ? Number(all[0].weight_kg) : fallbackWeight;
}

export function computeEventPace(
  goal: CountdownGoal,
  weightLogs: WeightLog[],
  todayISO: string
): EventPaceInfo {
  const totalDays = Math.max(1, daysBetweenISO(goal.start_date, goal.target_date));
  const daysLeft = Math.max(0, daysBetweenISO(todayISO, goal.target_date));
  const elapsedDays = Math.max(0, totalDays - daysLeft);

  const startW = goal.start_weight_kg ?? 47.5;
  const targetW = goal.target_weight_kg ?? 45.0;
  const currentW = getLatestMorningWeight(weightLogs, startW);

  const totalDelta = startW - targetW;
  let progressPct = 0;
  let paceStatus: EventPaceInfo['paceStatus'] = 'on_track';
  let aheadDays = 0;

  if (Math.abs(totalDelta) > 0.05) {
    const achieved = startW - currentW;
    progressPct = Math.max(0, Math.min(100, Math.round((achieved / totalDelta) * 100)));
    const expectedPct = Math.min(100, (elapsedDays / totalDays) * 100);
    const diffPct = progressPct - expectedPct;
    if (diffPct >= 3) {
      paceStatus = 'ahead';
      aheadDays = Math.max(1, Math.round((diffPct / 100) * totalDays));
    } else if (diffPct >= -8) {
      paceStatus = 'on_track';
    } else {
      paceStatus = 'gentle';
    }
  } else {
    progressPct = Math.max(0, Math.min(100, Math.round((elapsedDays / totalDays) * 100)));
    paceStatus = 'on_track';
  }

  return {
    daysLeft,
    totalDays,
    elapsedDays,
    currentWeightKg: currentW,
    progressPct,
    paceStatus,
    aheadDays,
  };
}

export function computeDailySummaryForDate(params: {
  userId: string;
  dateISO: string;
  profile: Profile;
  goal: CountdownGoal;
  meals: Meal[];
  hydrationLogs: HydrationLog[];
  locale: Locale;
  hotDayBonusMl?: number;
}): DailySummary {
  const dayMeals = params.meals.filter((m) => m.meal_date === params.dateISO);
  const dayWater = params.hydrationLogs.filter((h) => h.logged_date === params.dateISO);

  const total_kcal = dayMeals.reduce((sum, m) => sum + Math.round(m.total_kcal), 0);
  const protein_g = Number(dayMeals.reduce((sum, m) => sum + m.protein_g, 0).toFixed(1));
  const carbs_g = Number(dayMeals.reduce((sum, m) => sum + m.carbs_g, 0).toFixed(1));
  const fat_g = Number(dayMeals.reduce((sum, m) => sum + m.fat_g, 0).toFixed(1));
  const fiber_g = Number(dayMeals.reduce((sum, m) => sum + m.fiber_g, 0).toFixed(1));

  const bonusWater = dayMeals.reduce((sum, m) => sum + (m.hydration_bonus_ml || 0), 0);
  const hotDayBonus = params.hotDayBonusMl ?? 0;
  const water_target_ml = params.profile.base_water_ml + bonusWater + hotDayBonus;
  const water_logged_ml = dayWater.reduce((sum, h) => sum + h.amount_ml, 0);

  const scoredMeals = dayMeals.filter((m) => m.veggie_score !== null);
  const avg_veggie_score =
    scoredMeals.length > 0
      ? Number(
          (
            scoredMeals.reduce((sum, m) => sum + (m.veggie_score ?? 3), 0) /
            scoredMeals.length
          ).toFixed(1)
        )
      : null;

  // Smart Rebalance Engine: gentle, encouraging, zero guilt
  let rebalance_note: string | null = null;
  const overKcal = total_kcal - params.goal.daily_kcal_target;
  const hasSaltyOrLowVeggie = dayMeals.some((m) => m.high_sodium || m.low_veggie);

  if (overKcal > 0) {
    rebalance_note =
      params.locale === 'vi'
        ? `Hôm nay bạn linh hoạt hơn khoảng +${overKcal} kcal — không sao cả! Ngày mai chỉ cần thêm canh rau xanh và giảm nhẹ 1/3 chén cơm là cơ thể tự cân bằng êm ái.`
        : `You flexed about +${overKcal} kcal today — totally okay! Tomorrow, add a leafy soup and ease slightly on carbs to glide right back on rhythm.`;
  } else if (hasSaltyOrLowVeggie && dayMeals.length > 0) {
    rebalance_note =
      params.locale === 'vi'
        ? 'Bữa trưa hơi đậm vị & ít rau — tối nay thêm 1 bát canh rau xanh và giảm nhẹ tinh bột là vừa đẹp nhịp!'
        : 'Lunch was a bit savory & light on greens — a bowl of veggie soup and lighter carbs tonight will keep you right on rhythm!';
  } else if (dayMeals.length >= 2 && fiber_g < 12) {
    rebalance_note =
      params.locale === 'vi'
        ? 'Chất xơ hôm nay còn hơi nhẹ — thử thêm một đĩa rau luộc hoặc trái cây ít ngọt vào bữa tới nhé.'
        : 'Fiber is a little light so far — adding steamed greens or low-sugar fruit next meal will feel great.';
  }

  return {
    user_id: params.userId,
    summary_date: params.dateISO,
    total_kcal,
    protein_g,
    carbs_g,
    fat_g,
    fiber_g,
    water_target_ml,
    water_logged_ml,
    avg_veggie_score,
    rebalance_note,
  };
}

export interface ParsedQuickItem {
  name: string;
  estimated_portion: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  high_sodium: boolean;
  high_sugar: boolean;
  has_caffeine: boolean;
  hydration_bonus_ml: number;
  is_veggie: boolean;
}

interface FoodMatcher {
  keywords: string[];
  viPortion: string;
  enPortion: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  high_sodium?: boolean;
  high_sugar?: boolean;
  has_caffeine?: boolean;
  hydration_bonus_ml?: number;
  is_veggie?: boolean;
}

const QUICK_FOOD_DB: FoodMatcher[] = [
  {
    keywords: ['sandwich', 'bánh mì', 'banh mi', 'toast'],
    viPortion: '1 lát (~30g)',
    enPortion: '1 slice (~30g)',
    kcal: 80,
    protein_g: 2.5,
    carbs_g: 15.5,
    fat_g: 0.9,
    fiber_g: 1.0,
  },
  {
    keywords: ['trà sữa', 'tra sua', 'milk tea', 'boba'],
    viPortion: '1 ly nhỏ (~150ml)',
    enPortion: '1 small cup (~150ml)',
    kcal: 145,
    protein_g: 1.5,
    carbs_g: 26.0,
    fat_g: 3.5,
    fiber_g: 0,
    high_sugar: true,
    has_caffeine: true,
    hydration_bonus_ml: 200,
  },
  {
    keywords: ['cà phê', 'ca phe', 'coffee', 'latte', 'americano'],
    viPortion: '1 ly vừa (~150ml)',
    enPortion: '1 medium cup (~150ml)',
    kcal: 75,
    protein_g: 1.5,
    carbs_g: 11.0,
    fat_g: 2.5,
    fiber_g: 0,
    has_caffeine: true,
    hydration_bonus_ml: 200,
  },
  {
    keywords: ['canh rau', 'rau luộc', 'rau xanh', 'salad', 'veggie', 'vegetable', 'greens', 'soup'],
    viPortion: '1 bát vừa (~180g)',
    enPortion: '1 medium bowl (~180g)',
    kcal: 45,
    protein_g: 2.8,
    carbs_g: 6.5,
    fat_g: 0.8,
    fiber_g: 4.5,
    is_veggie: true,
  },
  {
    keywords: ['nước mắm', 'nuoc mam', 'nước chấm', 'sauce', 'dipping', 'chấm'],
    viPortion: '1 muỗng canh (~15ml)',
    enPortion: '1 tbsp (~15ml)',
    kcal: 25,
    protein_g: 1.2,
    carbs_g: 4.5,
    fat_g: 0.1,
    fiber_g: 0,
    high_sodium: true,
    hydration_bonus_ml: 150,
  },
  {
    keywords: ['trứng', 'trung', 'egg'],
    viPortion: '1 quả (~55g)',
    enPortion: '1 egg (~55g)',
    kcal: 85,
    protein_g: 6.8,
    carbs_g: 0.6,
    fat_g: 5.8,
    fiber_g: 0,
  },
  {
    keywords: ['cơm', 'com', 'rice'],
    viPortion: '1/2 chén (~100g)',
    enPortion: '1/2 bowl (~100g)',
    kcal: 130,
    protein_g: 2.6,
    carbs_g: 28.0,
    fat_g: 0.3,
    fiber_g: 0.5,
  },
  {
    keywords: ['ức gà', 'uc ga', 'chicken', 'đậu hũ', 'dau hu', 'tofu'],
    viPortion: '1 phần nhỏ (~100g)',
    enPortion: '1 small serving (~100g)',
    kcal: 155,
    protein_g: 24.0,
    carbs_g: 2.0,
    fat_g: 5.0,
    fiber_g: 0.5,
  },
  {
    keywords: ['chuối', 'chuoi', 'banana', 'táo', 'apple', 'trái cây', 'fruit', 'ổi', 'dưa'],
    viPortion: '1 phần vừa (~110g)',
    enPortion: '1 medium serving (~110g)',
    kcal: 75,
    protein_g: 1.0,
    carbs_g: 18.0,
    fat_g: 0.3,
    fiber_g: 3.0,
    is_veggie: true,
  },
  {
    keywords: ['sữa chua', 'sua chua', 'yogurt'],
    viPortion: '1 hộp (~100g)',
    enPortion: '1 cup (~100g)',
    kcal: 85,
    protein_g: 4.2,
    carbs_g: 11.0,
    fat_g: 2.5,
    fiber_g: 0,
  },
];

export function parseQuickAddText(rawText: string, locale: Locale): ParsedQuickItem {
  const trimmed = rawText.trim();
  const lower = trimmed.toLowerCase();

  // Detect optional numeric multiplier like "2 trứng" or "2 slices"
  const numMatch = lower.match(/^(\d+(?:\.\d+)?)\s+/);
  const qty = numMatch ? Math.min(5, Math.max(0.5, parseFloat(numMatch[1]))) : 1;

  const matched = QUICK_FOOD_DB.find((entry) =>
    entry.keywords.some((kw) => lower.includes(kw))
  );

  if (matched) {
    return {
      name: trimmed,
      estimated_portion: locale === 'vi' ? matched.viPortion : matched.enPortion,
      kcal: Math.round(matched.kcal * qty),
      protein_g: Number((matched.protein_g * qty).toFixed(1)),
      carbs_g: Number((matched.carbs_g * qty).toFixed(1)),
      fat_g: Number((matched.fat_g * qty).toFixed(1)),
      fiber_g: Number((matched.fiber_g * qty).toFixed(1)),
      high_sodium: Boolean(matched.high_sodium),
      high_sugar: Boolean(matched.high_sugar),
      has_caffeine: Boolean(matched.has_caffeine),
      hydration_bonus_ml: matched.hydration_bonus_ml ?? 0,
      is_veggie: Boolean(matched.is_veggie),
    };
  }

  return {
    name: trimmed,
    estimated_portion: locale === 'vi' ? '1 phần ước tính' : '1 estimated serving',
    kcal: Math.round(120 * qty),
    protein_g: Number((6.0 * qty).toFixed(1)),
    carbs_g: Number((15.0 * qty).toFixed(1)),
    fat_g: Number((4.0 * qty).toFixed(1)),
    fiber_g: Number((1.5 * qty).toFixed(1)),
    high_sodium: false,
    high_sugar: false,
    has_caffeine: false,
    hydration_bonus_ml: 0,
    is_veggie: false,
  };
}

export function getNextHydrationReminderTime(profile: Profile, workEndMinute = 30): string {
  const now = new Date();
  const startMin = profile.work_start_hour * 60;
  const endMin = profile.work_end_hour * 60 + workEndMinute;
  const interval = Math.max(30, profile.reminder_interval_min || 90);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  for (let m = startMin; m <= endMin; m += interval) {
    if (m > nowMin) {
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    }
  }
  const hh = String(profile.work_start_hour).padStart(2, '0');
  return `${hh}:00`;
}

// ====================================================================
// Live BMI Calculation (WHO / Asian-Friendly Calm Categories)
// ====================================================================

export type BmiCategory = 'underweight' | 'healthy' | 'mildly_above' | 'higher';

export function calculateBmi(weightKg: number, heightCm: number): number {
  const safeHeightM = Math.max(1.2, Math.min(2.3, heightCm / 100));
  const raw = weightKg / (safeHeightM * safeHeightM);
  return Math.round(raw * 10) / 10;
}

export function getBmiCategory(bmi: number): BmiCategory {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 23.0) return 'healthy';
  if (bmi < 25.0) return 'mildly_above';
  return 'higher';
}

export function getBmiPositionPct(bmi: number): number {
  // Maps BMI 15.0 .. 29.0 onto 0% .. 100% cleanly across the 4 visual zones
  const minBmi = 15.0;
  const maxBmi = 29.0;
  const clamped = Math.max(minBmi, Math.min(maxBmi, bmi));
  return Math.round(((clamped - minBmi) / (maxBmi - minBmi)) * 100);
}

// ====================================================================
// Contextual Food Suggestions ("Nên bổ sung hôm nay" / "Smart Add-ons")
// ====================================================================

export type SuggestionReasonKey = 'fiber' | 'protein' | 'hydrating' | 'light' | 'balanced';

export interface SmartFoodSuggestion {
  id: string;
  name: string;
  portion: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  veggie_score: 1 | 2 | 3 | 4 | 5;
  meal_type: 'dinner' | 'snack';
  reasonKey: SuggestionReasonKey;
  waterRich?: boolean;
}

interface CatalogFood {
  id: string;
  viName: string;
  enName: string;
  viPortion: string;
  enPortion: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  veggie_score: 1 | 2 | 3 | 4 | 5;
  meal_type: 'dinner' | 'snack';
  tags: SuggestionReasonKey[];
  waterRich?: boolean;
}

const SMART_FOOD_CATALOG: CatalogFood[] = [
  {
    id: 'sug-veggie-soup',
    viName: 'Canh rau ngót nấu thanh',
    enName: 'Clear leafy veggie broth',
    viPortion: '1 bát vừa (~200ml)',
    enPortion: '1 warm bowl (~200ml)',
    kcal: 45,
    protein_g: 3.0,
    carbs_g: 5.5,
    fat_g: 0.8,
    fiber_g: 4.5,
    veggie_score: 5,
    meal_type: 'dinner',
    tags: ['fiber', 'light'],
    waterRich: true,
  },
  {
    id: 'sug-boiled-greens',
    viName: 'Rau cải luộc chấm nhẹ',
    enName: 'Steamed leafy greens',
    viPortion: '1 đĩa vừa (~150g)',
    enPortion: '1 medium plate (~150g)',
    kcal: 50,
    protein_g: 3.2,
    carbs_g: 6.0,
    fat_g: 0.6,
    fiber_g: 4.8,
    veggie_score: 5,
    meal_type: 'dinner',
    tags: ['fiber', 'light'],
  },
  {
    id: 'sug-cucumber-salad',
    viName: 'Salad dưa leo cà chua',
    enName: 'Cucumber & tomato salad',
    viPortion: '1 bát nhỏ (~140g)',
    enPortion: '1 crisp bowl (~140g)',
    kcal: 45,
    protein_g: 1.5,
    carbs_g: 8.5,
    fat_g: 0.5,
    fiber_g: 3.4,
    veggie_score: 5,
    meal_type: 'dinner',
    tags: ['fiber', 'hydrating', 'light'],
    waterRich: true,
  },
  {
    id: 'sug-guava',
    viName: 'Ổi cắt lát tươi',
    enName: 'Fresh guava slices',
    viPortion: '1 quả nhỏ (~100g)',
    enPortion: '1 small guava (~100g)',
    kcal: 68,
    protein_g: 2.5,
    carbs_g: 14.0,
    fat_g: 0.9,
    fiber_g: 5.4,
    veggie_score: 4,
    meal_type: 'snack',
    tags: ['fiber', 'light', 'balanced'],
  },
  {
    id: 'sug-boiled-egg',
    viName: 'Trứng luộc lòng đào',
    enName: 'Soft-boiled egg',
    viPortion: '1 quả (~55g)',
    enPortion: '1 egg (~55g)',
    kcal: 78,
    protein_g: 6.8,
    carbs_g: 0.6,
    fat_g: 5.3,
    fiber_g: 0,
    veggie_score: 3,
    meal_type: 'snack',
    tags: ['protein', 'light'],
  },
  {
    id: 'sug-greek-yogurt',
    viName: 'Sữa chua Hy Lạp không đường',
    enName: 'Unsweetened Greek yogurt',
    viPortion: '1 hũ nhỏ (~100g)',
    enPortion: '1 small cup (~100g)',
    kcal: 90,
    protein_g: 9.5,
    carbs_g: 4.5,
    fat_g: 3.2,
    fiber_g: 0,
    veggie_score: 3,
    meal_type: 'snack',
    tags: ['protein', 'light', 'balanced'],
  },
  {
    id: 'sug-steamed-tofu',
    viName: 'Đậu hũ non hấp hành gừng',
    enName: 'Steamed silken tofu',
    viPortion: '1/2 bìa (~120g)',
    enPortion: '1/2 block (~120g)',
    kcal: 95,
    protein_g: 10.2,
    carbs_g: 2.8,
    fat_g: 4.8,
    fiber_g: 0.8,
    veggie_score: 3,
    meal_type: 'dinner',
    tags: ['protein'],
  },
  {
    id: 'sug-chicken-breast',
    viName: 'Ức gà áp chảo ít dầu',
    enName: 'Lean seared chicken breast',
    viPortion: '~85g thịt nạc',
    enPortion: '~85g lean cut',
    kcal: 135,
    protein_g: 25.0,
    carbs_g: 0.5,
    fat_g: 3.2,
    fiber_g: 0,
    veggie_score: 3,
    meal_type: 'dinner',
    tags: ['protein'],
  },
  {
    id: 'sug-watermelon',
    viName: 'Dưa hấu tươi mát',
    enName: 'Fresh watermelon cubes',
    viPortion: '1 chén (~180g)',
    enPortion: '1 cup (~180g)',
    kcal: 55,
    protein_g: 1.1,
    carbs_g: 13.5,
    fat_g: 0.3,
    fiber_g: 1.0,
    veggie_score: 4,
    meal_type: 'snack',
    tags: ['hydrating', 'light'],
    waterRich: true,
  },
  {
    id: 'sug-pomelo',
    viName: 'Bưởi tách múi thanh mát',
    enName: 'Fresh pomelo segments',
    viPortion: '3–4 múi (~150g)',
    enPortion: '1 small bowl (~150g)',
    kcal: 58,
    protein_g: 1.2,
    carbs_g: 14.0,
    fat_g: 0.1,
    fiber_g: 2.2,
    veggie_score: 4,
    meal_type: 'snack',
    tags: ['hydrating', 'fiber', 'light'],
    waterRich: true,
  },
  {
    id: 'sug-apple',
    viName: 'Táo giòn nguyên vỏ',
    enName: 'Crisp whole apple',
    viPortion: '1 quả nhỏ (~130g)',
    enPortion: '1 small apple (~130g)',
    kcal: 68,
    protein_g: 0.4,
    carbs_g: 17.5,
    fat_g: 0.2,
    fiber_g: 3.2,
    veggie_score: 4,
    meal_type: 'snack',
    tags: ['fiber', 'balanced'],
  },
];

export interface ContextualSuggestionsResult {
  items: SmartFoodSuggestion[];
  tightBudget: boolean;
  needsHydrationNudge: boolean;
}

export function getContextualFoodSuggestions(params: {
  todaySummary: DailySummary;
  activeGoal: CountdownGoal;
  todayMeals: Meal[];
  locale: Locale;
}): ContextualSuggestionsResult {
  const { todaySummary, activeGoal, todayMeals, locale } = params;
  const remainingKcal = activeGoal.daily_kcal_target - todaySummary.total_kcal;
  const tightBudget = remainingKcal < 250;

  const fiberTarget = Math.max(1, activeGoal.daily_fiber_g ?? 25);
  const proteinTarget = Math.max(1, activeGoal.daily_protein_g ?? 95);

  const lowFiberOrVeggie =
    (todaySummary.avg_veggie_score !== null && todaySummary.avg_veggie_score < 3) ||
    todaySummary.fiber_g / fiberTarget < 0.6;
  const lowProtein = todaySummary.protein_g / proteinTarget < 0.6;
  const needsHydrationNudge = todayMeals.some(
    (m) => m.high_sodium || m.has_caffeine
  );

  const picked: Array<{ food: CatalogFood; reasonKey: SuggestionReasonKey }> = [];
  const usedIds = new Set<string>();

  const pickFirst = (predicate: (f: CatalogFood) => boolean, reasonKey: SuggestionReasonKey) => {
    const found = SMART_FOOD_CATALOG.find(
      (f) => !usedIds.has(f.id) && predicate(f)
    );
    if (found) {
      usedIds.add(found.id);
      picked.push({ food: found, reasonKey });
    }
  };

  if (tightBudget) {
    // Prioritize very light snacks when remaining kcal < 250
    if (lowFiberOrVeggie) {
      pickFirst((f) => f.id === 'sug-veggie-soup', 'light');
    } else {
      pickFirst((f) => f.id === 'sug-guava', 'light');
    }
    if (needsHydrationNudge) {
      pickFirst((f) => f.id === 'sug-pomelo' || f.id === 'sug-watermelon', 'hydrating');
    } else {
      pickFirst((f) => f.id === 'sug-greek-yogurt', 'light');
    }
    if (picked.length < 3) {
      pickFirst((f) => f.tags.includes('light') && f.kcal <= 95, 'light');
    }
  } else {
    if (lowFiberOrVeggie) {
      pickFirst((f) => f.id === 'sug-veggie-soup' || f.id === 'sug-boiled-greens', 'fiber');
    }
    if (lowProtein) {
      pickFirst(
        (f) => f.id === 'sug-greek-yogurt' || f.id === 'sug-steamed-tofu' || f.id === 'sug-boiled-egg',
        'protein'
      );
    }
    if (needsHydrationNudge) {
      pickFirst((f) => f.id === 'sug-pomelo' || f.id === 'sug-watermelon' || f.id === 'sug-cucumber-salad', 'hydrating');
    }
    // Fill up to 3 relevant everyday choices
    if (picked.length < 3 && lowFiberOrVeggie) {
      pickFirst((f) => f.tags.includes('fiber') && f.id !== 'sug-veggie-soup', 'fiber');
    }
    if (picked.length < 3 && lowProtein) {
      pickFirst((f) => f.tags.includes('protein'), 'protein');
    }
    while (picked.length < 3) {
      const before = picked.length;
      pickFirst((f) => f.tags.includes('balanced') || f.tags.includes('light'), 'balanced');
      if (picked.length === before) break;
    }
  }

  return {
    tightBudget,
    needsHydrationNudge,
    items: picked.slice(0, 3).map(({ food, reasonKey }) => ({
      id: food.id,
      name: locale === 'vi' ? food.viName : food.enName,
      portion: locale === 'vi' ? food.viPortion : food.enPortion,
      kcal: food.kcal,
      protein_g: food.protein_g,
      carbs_g: food.carbs_g,
      fat_g: food.fat_g,
      fiber_g: food.fiber_g,
      veggie_score: food.veggie_score,
      meal_type: food.meal_type,
      reasonKey,
      waterRich: food.waterRich,
    })),
  };
}

// ====================================================================
// Multi-Beverage Hydration Ratios & Smart Non-Spam Reminder Engine
// ====================================================================

export interface DrinkSpec {
  id: DrinkType;
  emoji: string;
  ratio: number; // e.g., 1.0, 0.95, 0.80, 0.90, 0.70, 1.05
  kcalPer100ml: number;
  fixedKcal?: number;
  proteinPer100ml: number;
  carbsPer100ml: number;
  fatPer100ml: number;
  hasCaffeine?: boolean;
  highSugar?: boolean;
  defaultLogSnackKcal?: boolean;
}

export const DRINK_CATALOG: DrinkSpec[] = [
  {
    id: 'water',
    emoji: '💧',
    ratio: 1.0,
    kcalPer100ml: 0,
    proteinPer100ml: 0,
    carbsPer100ml: 0,
    fatPer100ml: 0,
  },
  {
    id: 'tea',
    emoji: '🍵',
    ratio: 0.95,
    kcalPer100ml: 0,
    proteinPer100ml: 0,
    carbsPer100ml: 0,
    fatPer100ml: 0,
  },
  {
    id: 'black_coffee',
    emoji: '☕',
    ratio: 0.8,
    kcalPer100ml: 2,
    fixedKcal: 5,
    proteinPer100ml: 0.2,
    carbsPer100ml: 0.3,
    fatPer100ml: 0,
    hasCaffeine: true,
  },
  {
    id: 'milk_soy',
    emoji: '🥛',
    ratio: 0.9,
    kcalPer100ml: 60,
    proteinPer100ml: 3.3,
    carbsPer100ml: 4.8,
    fatPer100ml: 3.0,
  },
  {
    id: 'milk_tea',
    emoji: '🧋',
    ratio: 0.7,
    kcalPer100ml: 80,
    proteinPer100ml: 0.8,
    carbsPer100ml: 15.0,
    fatPer100ml: 2.0,
    hasCaffeine: true,
    highSugar: true,
    defaultLogSnackKcal: true,
  },
  {
    id: 'coconut_water',
    emoji: '🥥',
    ratio: 1.05,
    kcalPer100ml: 20,
    proteinPer100ml: 0.7,
    carbsPer100ml: 4.2,
    fatPer100ml: 0.2,
  },
];

export function getDrinkSpec(drinkType: DrinkType): DrinkSpec {
  return DRINK_CATALOG.find((d) => d.id === drinkType) ?? DRINK_CATALOG[0];
}

export function calculateDrinkHydration(drinkType: DrinkType, rawAmountMl: number) {
  const spec = getDrinkSpec(drinkType);
  const safeMl = Math.max(10, Math.min(2000, Math.round(rawAmountMl)));
  const effective_hydration_ml = Math.round(safeMl * spec.ratio);
  const factor = safeMl / 100;
  const kcal =
    spec.fixedKcal !== undefined
      ? spec.fixedKcal
      : Math.round(spec.kcalPer100ml * factor);
  return {
    spec,
    raw_amount_ml: safeMl,
    effective_hydration_ml,
    hydration_ratio: spec.ratio,
    kcal,
    protein_g: Number((spec.proteinPer100ml * factor).toFixed(1)),
    carbs_g: Number((spec.carbsPer100ml * factor).toFixed(1)),
    fat_g: Number((spec.fatPer100ml * factor).toFixed(1)),
  };
}

export interface SmartReminderStatus {
  state: 'disabled' | 'goal_reached' | 'on_pace' | 'next_nudge';
  nextTimeLabel: string;
}

function formatClockMin(totalMinutes: number): string {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getSmartHydrationReminderStatus(params: {
  profile: Profile;
  todayHydrationLogs: HydrationLog[];
  waterLoggedMl: number;
  waterTargetMl: number;
  remindersEnabled: boolean;
  workEndMinute?: number;
}): SmartReminderStatus {
  const {
    profile,
    todayHydrationLogs,
    waterLoggedMl,
    waterTargetMl,
    remindersEnabled,
    workEndMinute = 30,
  } = params;

  const fallbackTime = getNextHydrationReminderTime(profile, workEndMinute);

  if (!remindersEnabled) {
    return { state: 'disabled', nextTimeLabel: fallbackTime };
  }

  if (waterLoggedMl >= waterTargetMl) {
    return { state: 'goal_reached', nextTimeLabel: fallbackTime };
  }

  const now = new Date();
  const nowMs = now.getTime();
  const intervalMin = Math.max(30, profile.reminder_interval_min || 90);
  const startMin = profile.work_start_hour * 60;
  const endMin = profile.work_end_hour * 60 + workEndMinute;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  // Compute expected pace through the office window
  const windowSpan = Math.max(60, endMin - startMin);
  const elapsedRatio = Math.max(0, Math.min(1, (nowMin - startMin) / windowSpan));
  const expectedByNow = waterTargetMl * elapsedRatio;

  // Find the latest hydration log timestamp (up to now) to reset reminder countdown
  let latestLogMs: number | null = null;
  for (const log of todayHydrationLogs) {
    const parsed = Date.parse(log.created_at);
    if (
      !Number.isNaN(parsed) &&
      parsed <= nowMs + 60_000 &&
      (latestLogMs === null || parsed > latestLogMs)
    ) {
      latestLogMs = parsed;
    }
  }

  if (latestLogMs !== null) {
    const minutesSinceLast = (nowMs - latestLogMs) / (1000 * 60);
    const resetTargetDate = new Date(latestLogMs + intervalMin * 60 * 1000);
    const resetMin = resetTargetDate.getHours() * 60 + resetTargetDate.getMinutes();

    // Active drinker who just logged within the last 30 mins (or is on/ahead of pace within interval)
    if (
      (minutesSinceLast >= 0 && minutesSinceLast < Math.min(35, intervalMin)) ||
      (minutesSinceLast >= 0 &&
        minutesSinceLast < intervalMin &&
        waterLoggedMl >= expectedByNow * 0.9)
    ) {
      const nextLabel =
        resetMin <= endMin && resetMin >= startMin
          ? formatClockMin(resetMin)
          : fallbackTime;
      return { state: 'on_pace', nextTimeLabel: nextLabel };
    }

    if (minutesSinceLast >= 0 && minutesSinceLast < intervalMin) {
      const nextLabel =
        resetMin <= endMin && resetMin >= startMin
          ? formatClockMin(resetMin)
          : fallbackTime;
      return { state: 'next_nudge', nextTimeLabel: nextLabel };
    }
  }

  // If user is already ahead of office-hours pace today
  if (nowMin >= startMin && nowMin <= endMin && waterLoggedMl >= expectedByNow * 1.05) {
    return { state: 'on_pace', nextTimeLabel: fallbackTime };
  }

  return { state: 'next_nudge', nextTimeLabel: fallbackTime };
}


