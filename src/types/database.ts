export type Locale = 'vi' | 'en';
export type RegionCode = 'VN' | 'US' | 'EU' | 'JP';
export type CalibrationRef = 'VND_10000' | 'US_QUARTER' | 'EUR_1' | 'JPY_100';
export type ScaleRef = 'USER_FIST' | CalibrationRef | 'NONE';
export type ScaleDetected = 'USER_FIST' | CalibrationRef;
export type ActivityLevel = 'sedentary' | 'light' | 'moderate';
export type BiologicalSex = 'female' | 'male' | 'unspecified';
export type GoalType = 'weight_loss' | 'more_veggies' | 'high_protein' | 'low_sodium';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type ConfidenceLevel = 'high' | 'medium' | 'low';
export type MealItemSource = 'photo' | 'clarification' | 'text_voice';
export type DrinkType =
  | 'water'
  | 'tea'
  | 'black_coffee'
  | 'milk_soy'
  | 'milk_tea'
  | 'coconut_water';
export type HydrationChallengeType = 'off' | 'hydration_streak' | 'no_sugary_drinks';

// 1. profiles
export interface Profile {
  id: string;
  display_name: string | null;
  locale: Locale;
  region_code: RegionCode;
  biological_sex: BiologicalSex;
  fist_width_mm: number | null;
  fist_length_mm: number | null;
  calibrated_via: CalibrationRef | null;
  calibrated_at: string | null;
  default_scale_ref: ScaleRef;
  height_cm: number | null;
  birth_year: number | null;
  activity_level: ActivityLevel;
  base_water_ml: number;
  work_start_hour: number;
  work_end_hour: number;
  reminder_interval_min: number;
  created_at: string;
}

// 2. countdown_goals
export interface CountdownGoal {
  id: string;
  user_id: string;
  title: string;
  goal_type: GoalType;
  start_date: string; // YYYY-MM-DD
  target_date: string; // YYYY-MM-DD
  start_weight_kg: number | null;
  target_weight_kg: number | null;
  daily_kcal_target: number;
  daily_protein_g: number | null;
  daily_carbs_g: number | null;
  daily_fat_g: number | null;
  daily_fiber_g: number;
  is_active: boolean;
  created_at: string;
}

// 3. weight_logs
export interface WeightLog {
  id: string;
  user_id: string;
  logged_date: string; // YYYY-MM-DD
  weight_kg: number;
  is_morning_fasted: boolean;
  note: string | null;
  created_at: string;
}

// 4. meals
export interface Meal {
  id: string;
  user_id: string;
  meal_date: string; // YYYY-MM-DD
  meal_type: MealType;
  image_url: string | null;
  scale_detected: ScaleDetected | null;
  confidence: ConfidenceLevel;
  privacy_warning: boolean;
  user_note: string | null;
  total_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  veggie_score: 1 | 2 | 3 | 4 | 5 | null;
  high_sodium: boolean;
  high_sugar: boolean;
  low_veggie: boolean;
  has_caffeine: boolean;
  has_alcohol: boolean;
  hydration_bonus_ml: number;
  coach_note: string | null;
  next_meal_suggestion: string | null;
  created_at: string;
}

// 5. meal_items
export interface MealItem {
  id: string;
  meal_id: string;
  name: string;
  estimated_portion: string | null;
  portion_multiplier: number;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  source: MealItemSource;
}

// 6. hydration_logs
export interface HydrationLog {
  id: string;
  user_id: string;
  logged_date: string; // YYYY-MM-DD
  amount_ml: number; // effective_hydration_ml = Math.round(raw_amount_ml * hydration_ratio)
  raw_amount_ml?: number;
  drink_type?: DrinkType;
  hydration_ratio?: number;
  trigger_meal_id: string | null;
  created_at: string;
}

// 7. daily_summaries
export interface DailySummary {
  user_id: string;
  summary_date: string; // YYYY-MM-DD
  total_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  water_target_ml: number;
  water_logged_ml: number;
  avg_veggie_score: number | null;
  rebalance_note: string | null;
}

export type AuthMode = 'unauthenticated' | 'guest' | 'authenticated';

// Local client-only UI settings (kept separate so Supabase tables stay 1:1)
export interface ClientMeta {
  auth_mode: AuthMode;
  mock_auth_email?: string | null;
  mock_auth_provider?: 'google' | 'email' | null;
  onboarding_completed: boolean;
  hydration_reminders_enabled: boolean;
  work_end_minute: number; // e.g. 30 for 17:30
  seed_version: number;
  hydration_presets_ml: [number, number, number];
  hot_day_dates: string[];
  hydration_challenge_type: HydrationChallengeType;
  hydration_challenge_checkins: string[];
}

export interface ReadyByDatabase {
  profiles: Profile[];
  countdown_goals: CountdownGoal[];
  weight_logs: WeightLog[];
  meals: Meal[];
  meal_items: MealItem[];
  hydration_logs: HydrationLog[];
  daily_summaries: DailySummary[];
  client_meta: ClientMeta;
}

// AI Vision Clarification Schema (Section 6 of PRD)
export interface ClarificationOption {
  label: { vi: string; en: string };
  kcal_delta: number;
  fat_delta?: number;
  carbs_delta?: number;
  protein_delta?: number;
  hydration_delta_ml?: number;
}

export interface ClarificationQuestion {
  id: string;
  question: { vi: string; en: string };
  defaultIndex: number;
  options: ClarificationOption[];
}

export interface CameraPresetItem {
  id: string;
  name: { vi: string; en: string };
  estimated_portion: { vi: string; en: string };
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
}

export interface CameraMealPreset {
  id: string;
  title: { vi: string; en: string };
  subtitle: { vi: string; en: string };
  meal_type: MealType;
  image_url: string;
  confidence: ConfidenceLevel;
  veggie_score: 1 | 2 | 3 | 4 | 5;
  flags: {
    high_sodium: boolean;
    high_sugar: boolean;
    low_veggie: boolean;
    has_caffeine: boolean;
    has_alcohol: boolean;
  };
  hydration_bonus_ml: number;
  items: CameraPresetItem[];
  clarification_questions: ClarificationQuestion[];
  coach_note: { vi: string; en: string };
  next_meal_suggestion: { vi: string; en: string };
}
