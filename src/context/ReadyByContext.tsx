import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getOffsetDateISO, scaleDemoHistoricalSummary } from '../data/mockSeed';
import { getTranslations, type TranslationBundle } from '../i18n/translations';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  calculateDrinkHydration,
  computeDailySummaryForDate,
  parseQuickAddText,
  type SmartFoodSuggestion,
} from '../services/nutritionEngine';
import {
  clearAllLocalData,
  exportDatabaseAsJson,
  loadDatabase,
  resetDatabaseToDemo,
  saveDatabase,
  saveLocalePreference,
} from '../services/readyByStore';
import {
  deleteAllUserDataFromSupabase,
  deleteHydrationLogFromSupabase,
  deleteMealFromSupabase,
  fetchUserDatabaseFromSupabase,
  generateUuid,
  syncDailySummaryToSupabase,
  syncGoalToSupabase,
  syncHydrationLogToSupabase,
  syncMealWithItemsToSupabase,
  syncProfileToSupabase,
  syncWeightLogToSupabase,
  uploadMealImageToPrivateBucket,
} from '../services/supabaseSync';
import type {
  AuthMode,
  CalibrationRef,
  CountdownGoal,
  DailySummary,
  DrinkType,
  HydrationChallengeType,
  HydrationLog,
  Locale,
  Meal,
  MealItem,
  MealType,
  Profile,
  ReadyByDatabase,
  WeightLog,
} from '../types/database';
import { navigateTo } from '../utils/router';

export type ActiveTab = 'home' | 'insights' | 'profile';

export interface CloudSyncState {
  isSupabaseConfigured: boolean;
  authUser: { id: string; email: string | null } | null;
  authMode: AuthMode;
  isGuest: boolean;
  syncStatus: 'local_demo' | 'signed_out' | 'syncing' | 'synced' | 'error';
  signInWithGoogle: () => Promise<string | null>;
  signInWithPassword: (email: string, password: string) => Promise<string | null>;
  signUpWithPassword: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<string | null>;
  resetPassword: (email: string) => Promise<string | null>;
  continueAsGuest: () => void;
  signOut: () => Promise<void>;
  deleteAccountAndData: () => Promise<void>;
  syncNow: () => Promise<void>;
}

export interface NewMealPayload {
  meal_type: MealType;
  image_url: string | null;
  imageBlob?: Blob | null;
  scale_detected: Meal['scale_detected'];
  confidence: Meal['confidence'];
  veggie_score: 1 | 2 | 3 | 4 | 5;
  high_sodium: boolean;
  high_sugar: boolean;
  low_veggie: boolean;
  has_caffeine: boolean;
  has_alcohol: boolean;
  hydration_bonus_ml: number;
  coach_note: string;
  next_meal_suggestion: string;
  items: Array<Omit<MealItem, 'id' | 'meal_id'>>;
}

interface ReadyByContextValue {
  db: ReadyByDatabase;
  profile: Profile;
  activeGoal: CountdownGoal;
  todayISO: string;
  todaySummary: DailySummary;
  todayMeals: Meal[];
  getMealItems: (mealId: string) => MealItem[];
  todayHydrationLogs: HydrationLog[];
  last7Summaries: DailySummary[];
  weightLogs: WeightLog[];
  locale: Locale;
  t: TranslationBundle;
  setLocale: (locale: Locale) => void;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  showOnboarding: boolean;
  setShowOnboarding: (open: boolean) => void;
  cameraOpen: boolean;
  setCameraOpen: (open: boolean) => void;
  hydrationSheetOpen: boolean;
  hydrationSheetTab: 'drink' | 'detail';
  openHydrationSheet: (tab?: 'drink' | 'detail') => void;
  closeHydrationSheet: () => void;
  recalibrateModalOpen: boolean;
  setRecalibrateModalOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  cloudSync: CloudSyncState;
  // Mutations matching the 7 Supabase tables
  updateProfile: (patch: Partial<Profile>) => void;
  updateGoal: (patch: Partial<CountdownGoal>) => void;
  completeOnboarding: (params: {
    profilePatch: Partial<Profile>;
    goalPatch: Partial<CountdownGoal>;
    currentWeightKg?: number;
    workEndMinute?: number;
  }) => void;
  skipOnboardingToDemo: (profilePatch?: Partial<Profile>) => void;
  saveHandCalibration: (params: {
    fist_width_mm: number;
    fist_length_mm: number;
    calibrated_via: CalibrationRef;
  }) => void;
  addHydration: (amountMl: number, triggerMealId?: string | null) => void;
  logBeverage: (params: {
    drinkType: DrinkType;
    rawAmountMl: number;
    alsoLogSnackKcal?: boolean;
    triggerMealId?: string | null;
  }) => void;
  undoLastHydration: () => void;
  isHotDayToday: boolean;
  toggleHotDayToday: () => void;
  hydrationPresetsMl: [number, number, number];
  updateHydrationPresets: (presets: [number, number, number]) => void;
  setHydrationChallengeType: (type: HydrationChallengeType) => void;
  toggleChallengeCheckin: (dateISO: string) => void;
  addMeal: (payload: NewMealPayload) => void;
  deleteMeal: (mealId: string) => void;
  quickAddToMealType: (mealType: MealType, rawText: string) => void;
  quickAddSuggestedFood: (suggestion: SmartFoodSuggestion) => void;
  addWeightLog: (params: {
    weight_kg: number;
    logged_date: string;
    is_morning_fasted: boolean;
    note: string;
  }) => void;
  upsertCurrentWeight: (weightKg: number) => void;
  setHydrationRemindersEnabled: (enabled: boolean) => void;
  setWorkEndMinute: (minute: number) => void;
  exportUserData: () => void;
  resetDemo: () => void;
}

const ReadyByContext = createContext<ReadyByContextValue | null>(null);

function makeId(): string {
  return generateUuid();
}

export const ReadyByProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<ReadyByDatabase>(() => loadDatabase());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [hydrationSheetOpen, setHydrationSheetOpen] = useState(false);
  const [hydrationSheetTab, setHydrationSheetTab] = useState<'drink' | 'detail'>('drink');
  const [recalibrateModalOpen, setRecalibrateModalOpen] = useState(false);

  const openHydrationSheet = useCallback((tab: 'drink' | 'detail' = 'drink') => {
    setHydrationSheetTab(tab);
    setHydrationSheetOpen(true);
  }, []);

  const closeHydrationSheet = useCallback(() => {
    setHydrationSheetOpen(false);
  }, []);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<{ id: string; email: string | null } | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncState['syncStatus']>(
    isSupabaseConfigured ? 'signed_out' : 'local_demo'
  );
  const dbRef = useRef(db);
  dbRef.current = db;

  const todayISO = getOffsetDateISO(0);
  const profile = db.profiles[0];
  const activeGoal = db.countdown_goals.find((g) => g.is_active) ?? db.countdown_goals[0];
  const locale = profile.locale;
  const t = useMemo(() => getTranslations(locale), [locale]);
  const showOnboarding = !db.client_meta.onboarding_completed;

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const pullRemoteDatabase = useCallback(async (userId: string) => {
    setSyncStatus('syncing');
    const remote = await fetchUserDatabaseFromSupabase(userId, dbRef.current);
    if (remote) {
      setDb({
        ...remote,
        client_meta: {
          ...remote.client_meta,
          auth_mode: 'authenticated',
        },
      });
      setSyncStatus('synced');
    } else {
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = data.session?.user;
      if (user) {
        setAuthUser({ id: user.id, email: user.email ?? null });
        void pullRemoteDatabase(user.id);
      } else {
        setAuthUser(null);
        setSyncStatus('signed_out');
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const user = session?.user;
      if (user) {
        setAuthUser({ id: user.id, email: user.email ?? null });
        void pullRemoteDatabase(user.id);
        if (window.location.pathname === '/login') {
          navigateTo('/', { replace: true });
        }
      } else {
        setAuthUser(null);
        setSyncStatus('signed_out');
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [pullRemoteDatabase]);

  const signInWithGoogle = useCallback(async (): Promise<string | null> => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) return error.message;
      return null;
    }
    // Clean mock Google sign-in in demo mode when Supabase env vars are unset
    setDb((prev) => ({
      ...prev,
      client_meta: {
        ...prev.client_meta,
        auth_mode: 'authenticated',
        mock_auth_email: 'minhanh@gmail.com',
        mock_auth_provider: 'google',
      },
    }));
    showToast(
      locale === 'vi'
        ? 'Đã đăng nhập với Google (chế độ mẫu)!'
        : 'Signed in with Google (demo mode)!'
    );
    navigateTo('/', { replace: true });
    return null;
  }, [locale, showToast]);

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return error.message;
        setDb((prev) => ({
          ...prev,
          client_meta: { ...prev.client_meta, auth_mode: 'authenticated' },
        }));
        showToast(locale === 'vi' ? 'Đã đăng nhập & bắt đầu đồng bộ!' : 'Signed in & syncing!');
        navigateTo('/', { replace: true });
        return null;
      }
      // Clean mock sign-in in local demo mode
      setDb((prev) => ({
        ...prev,
        client_meta: {
          ...prev.client_meta,
          auth_mode: 'authenticated',
          mock_auth_email: email.trim(),
          mock_auth_provider: 'email',
        },
      }));
      showToast(locale === 'vi' ? 'Đã đăng nhập (chế độ mẫu)!' : 'Signed in (demo mode)!');
      navigateTo('/', { replace: true });
      return null;
    },
    [locale, showToast]
  );

  const signUpWithPassword = useCallback(
    async (email: string, password: string, displayName: string): Promise<string | null> => {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName, locale } },
        });
        if (error) return error.message;
        if (data.session) {
          setDb((prev) => ({
            ...prev,
            profiles: [{ ...prev.profiles[0], display_name: displayName || prev.profiles[0].display_name }],
            client_meta: { ...prev.client_meta, auth_mode: 'authenticated' },
          }));
          navigateTo('/', { replace: true });
        }
        showToast(
          locale === 'vi'
            ? 'Đã tạo tài khoản! Kiểm tra email nếu cần xác nhận.'
            : 'Account created! Check your email if confirmation is required.'
        );
        return null;
      }
      // Clean mock sign-up in local demo mode
      setDb((prev) => ({
        ...prev,
        profiles: [
          {
            ...prev.profiles[0],
            display_name: displayName.trim() || prev.profiles[0].display_name,
          },
        ],
        client_meta: {
          ...prev.client_meta,
          auth_mode: 'authenticated',
          mock_auth_email: email.trim(),
          mock_auth_provider: 'email',
        },
      }));
      showToast(locale === 'vi' ? 'Đã tạo tài khoản thành công!' : 'Account created!');
      navigateTo('/', { replace: true });
      return null;
    },
    [locale, showToast]
  );

  const resetPassword = useCallback(
    async (email: string): Promise<string | null> => {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/login`,
        });
        if (error) return error.message;
      }
      showToast(
        locale === 'vi'
          ? 'Đã gửi liên kết đặt lại mật khẩu tới email của bạn.'
          : 'Password reset link sent to your email.'
      );
      return null;
    },
    [locale, showToast]
  );

  const continueAsGuest = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      client_meta: {
        ...prev.client_meta,
        auth_mode: 'guest',
      },
    }));
    navigateTo('/', { replace: true });
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    setSyncStatus(isSupabaseConfigured ? 'signed_out' : 'local_demo');
    setDb((prev) => ({
      ...prev,
      client_meta: {
        ...prev.client_meta,
        auth_mode: 'unauthenticated',
        mock_auth_email: null,
        mock_auth_provider: null,
      },
    }));
    showToast(locale === 'vi' ? 'Đã đăng xuất khỏi ReadyBy' : 'Signed out of ReadyBy');
    navigateTo('/login', { replace: true });
  }, [locale, showToast]);

  const deleteAccountAndData = useCallback(async () => {
    if (authUser && isSupabaseConfigured && supabase) {
      await deleteAllUserDataFromSupabase(authUser.id);
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    setSyncStatus(isSupabaseConfigured ? 'signed_out' : 'local_demo');
    const cleanDb = clearAllLocalData(locale);
    setDb(cleanDb);
    setActiveTab('home');
    showToast(
      locale === 'vi'
        ? 'Đã xóa vĩnh viễn tài khoản và toàn bộ dữ liệu.'
        : 'Account and all associated data permanently deleted.'
    );
    navigateTo('/login', { replace: true });
  }, [authUser, locale, showToast]);

  const syncNow = useCallback(async () => {
    if (!authUser) return;
    await pullRemoteDatabase(authUser.id);
    showToast(locale === 'vi' ? 'Đã đồng bộ dữ liệu đám mây!' : 'Cloud data synced!');
  }, [authUser, locale, pullRemoteDatabase, showToast]);

  const syncTodaySummary = useCallback(
    (nextDb: ReadyByDatabase): ReadyByDatabase => {
      const p = nextDb.profiles[0];
      const g = nextDb.countdown_goals.find((x) => x.is_active) ?? nextDb.countdown_goals[0];
      const hotDayBonusMl = nextDb.client_meta.hot_day_dates.includes(todayISO) ? 300 : 0;
      const updated = computeDailySummaryForDate({
        userId: p.id,
        dateISO: todayISO,
        profile: p,
        goal: g,
        meals: nextDb.meals,
        hydrationLogs: nextDb.hydration_logs,
        locale: p.locale,
        hotDayBonusMl,
      });
      const existingIdx = nextDb.daily_summaries.findIndex(
        (s) => s.summary_date === todayISO
      );
      const nextSummaries = [...nextDb.daily_summaries];
      if (existingIdx >= 0) {
        nextSummaries[existingIdx] = updated;
      } else {
        nextSummaries.push(updated);
      }
      if (authUser && p.id === authUser.id) {
        void syncDailySummaryToSupabase(updated);
      }
      return {
        ...nextDb,
        daily_summaries: nextSummaries,
      };
    },
    [authUser, todayISO]
  );

  const setLocale = useCallback(
    (nextLocale: Locale) => {
      saveLocalePreference(nextLocale);
      setDb((prev) => {
        const updatedProfile: Profile = { ...prev.profiles[0], locale: nextLocale };
        if (authUser) void syncProfileToSupabase(updatedProfile);
        return syncTodaySummary({
          ...prev,
          profiles: [updatedProfile],
        });
      });
    },
    [authUser, syncTodaySummary]
  );

  const setShowOnboarding = useCallback((open: boolean) => {
    setDb((prev) => ({
      ...prev,
      client_meta: {
        ...prev.client_meta,
        onboarding_completed: !open,
      },
    }));
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<Profile>) => {
      if (patch.locale) {
        saveLocalePreference(patch.locale);
      }
      setDb((prev) => {
        const updatedProfile = { ...prev.profiles[0], ...patch };
        if (authUser) void syncProfileToSupabase(updatedProfile);
        const nextDb: ReadyByDatabase = {
          ...prev,
          profiles: [updatedProfile],
        };
        return syncTodaySummary(nextDb);
      });
    },
    [authUser, syncTodaySummary]
  );

  const updateGoal = useCallback(
    (patch: Partial<CountdownGoal>) => {
      setDb((prev) => {
        const nextGoals = prev.countdown_goals.map((g, idx) => {
          if (g.is_active || idx === 0) {
            const updatedGoal = { ...g, ...patch };
            if (authUser) void syncGoalToSupabase(updatedGoal);
            return updatedGoal;
          }
          return g;
        });
        return syncTodaySummary({
          ...prev,
          countdown_goals: nextGoals,
        });
      });
    },
    [authUser, syncTodaySummary]
  );

  const completeOnboarding = useCallback(
    (params: {
      profilePatch: Partial<Profile>;
      goalPatch: Partial<CountdownGoal>;
      currentWeightKg?: number;
      workEndMinute?: number;
    }) => {
      if (params.profilePatch.locale) {
        saveLocalePreference(params.profilePatch.locale);
      }
      setDb((prev) => {
        const updatedProfile: Profile = { ...prev.profiles[0], ...params.profilePatch };
        if (authUser) void syncProfileToSupabase(updatedProfile);

        const nextGoals = prev.countdown_goals.map((g, idx) => {
          if (g.is_active || idx === 0) {
            const updatedGoal = { ...g, ...params.goalPatch };
            if (authUser) void syncGoalToSupabase(updatedGoal);
            return updatedGoal;
          }
          return g;
        });

        let nextWeights = prev.weight_logs;
        const latestFasted = prev.weight_logs
          .filter((w) => w.is_morning_fasted)
          .sort((a, b) => b.logged_date.localeCompare(a.logged_date))[0];
        const baselineWeight = latestFasted?.weight_kg ?? prev.countdown_goals[0]?.start_weight_kg ?? 47.5;
        if (
          params.currentWeightKg &&
          params.currentWeightKg > 25 &&
          Math.abs(params.currentWeightKg - baselineWeight) > 0.05
        ) {
          const roundedW = Number(params.currentWeightKg.toFixed(1));
          const todayIdx = prev.weight_logs.findIndex(
            (w) => w.logged_date === todayISO && w.is_morning_fasted
          );
          if (todayIdx >= 0) {
            const updatedWeight: WeightLog = {
              ...prev.weight_logs[todayIdx],
              weight_kg: roundedW,
            };
            if (authUser) void syncWeightLogToSupabase(updatedWeight);
            nextWeights = prev.weight_logs.map((w, i) => (i === todayIdx ? updatedWeight : w));
          } else {
            const newWeight: WeightLog = {
              id: makeId(),
              user_id: updatedProfile.id,
              logged_date: todayISO,
              weight_kg: roundedW,
              is_morning_fasted: true,
              note:
                updatedProfile.locale === 'vi'
                  ? 'Cân ban đầu khi thiết lập'
                  : 'Initial onboarding weigh-in',
              created_at: new Date().toISOString(),
            };
            if (authUser) void syncWeightLogToSupabase(newWeight);
            nextWeights = [...prev.weight_logs, newWeight];
          }
        }
        const nextDb: ReadyByDatabase = {
          ...prev,
          profiles: [updatedProfile],
          countdown_goals: nextGoals,
          weight_logs: nextWeights,
          client_meta: {
            ...prev.client_meta,
            onboarding_completed: true,
            work_end_minute: params.workEndMinute ?? prev.client_meta.work_end_minute,
          },
        };
        return syncTodaySummary(nextDb);
      });
      setActiveTab('home');
    },
    [authUser, syncTodaySummary, todayISO]
  );

  const skipOnboardingToDemo = useCallback(
    (profilePatch?: Partial<Profile>) => {
      setDb((prev) => {
        const updatedProfile = profilePatch
          ? { ...prev.profiles[0], ...profilePatch }
          : prev.profiles[0];
        if (profilePatch && authUser) void syncProfileToSupabase(updatedProfile);
        return syncTodaySummary({
          ...prev,
          profiles: [updatedProfile],
          client_meta: {
            ...prev.client_meta,
            onboarding_completed: true,
          },
        });
      });
      setActiveTab('home');
    },
    [authUser, syncTodaySummary]
  );

  const saveHandCalibration = useCallback(
    (params: {
      fist_width_mm: number;
      fist_length_mm: number;
      calibrated_via: CalibrationRef;
    }) => {
      updateProfile({
        fist_width_mm: Number(params.fist_width_mm.toFixed(1)),
        fist_length_mm: Number(params.fist_length_mm.toFixed(1)),
        calibrated_via: params.calibrated_via,
        calibrated_at: new Date().toISOString(),
        default_scale_ref: 'USER_FIST',
      });
    },
    [updateProfile]
  );

  const isHotDayToday = db.client_meta.hot_day_dates.includes(todayISO);
  const hydrationPresetsMl = db.client_meta.hydration_presets_ml;

  const logBeverage = useCallback(
    (params: {
      drinkType: DrinkType;
      rawAmountMl: number;
      alsoLogSnackKcal?: boolean;
      triggerMealId?: string | null;
    }) => {
      const calc = calculateDrinkHydration(params.drinkType, params.rawAmountMl);
      const drinkLabel = t.hydrationUpgrade.drinks[params.drinkType];
      const shouldLogSnack = Boolean(params.alsoLogSnackKcal && calc.kcal > 0);

      setDb((prev) => {
        const entry: HydrationLog = {
          id: makeId(),
          user_id: prev.profiles[0].id,
          logged_date: todayISO,
          amount_ml: calc.effective_hydration_ml,
          raw_amount_ml: calc.raw_amount_ml,
          drink_type: params.drinkType,
          hydration_ratio: calc.hydration_ratio,
          trigger_meal_id: params.triggerMealId ?? null,
          created_at: new Date().toISOString(),
        };
        if (authUser) void syncHydrationLogToSupabase(entry);

        let nextMeals = prev.meals;
        let nextItems = prev.meal_items;

        if (shouldLogSnack) {
          const mealId = makeId();
          const snackMeal: Meal = {
            id: mealId,
            user_id: prev.profiles[0].id,
            meal_date: todayISO,
            meal_type: 'snack',
            image_url: null,
            scale_detected: null,
            confidence: 'high',
            privacy_warning: false,
            user_note: null,
            total_kcal: calc.kcal,
            protein_g: calc.protein_g,
            carbs_g: calc.carbs_g,
            fat_g: calc.fat_g,
            fiber_g: 0,
            veggie_score: 2,
            high_sodium: false,
            high_sugar: Boolean(calc.spec.highSugar),
            low_veggie: false,
            has_caffeine: Boolean(calc.spec.hasCaffeine),
            has_alcohol: false,
            hydration_bonus_ml: 0,
            coach_note:
              prev.profiles[0].locale === 'vi'
                ? `Đã ghi nhận ${drinkLabel} (${calc.raw_amount_ml} ml) — thưởng thức thoải mái và nhấp thêm nước lọc nhé!`
                : `Logged ${drinkLabel} (${calc.raw_amount_ml} ml) — enjoy mindfully and sip plain water alongside!`,
            next_meal_suggestion: null,
            created_at: new Date().toISOString(),
          };
          const snackItem: MealItem = {
            id: makeId(),
            meal_id: mealId,
            name: drinkLabel,
            estimated_portion: `${calc.raw_amount_ml} ml`,
            portion_multiplier: 1.0,
            kcal: calc.kcal,
            protein_g: calc.protein_g,
            carbs_g: calc.carbs_g,
            fat_g: calc.fat_g,
            fiber_g: 0,
            source: 'text_voice',
          };
          if (authUser) void syncMealWithItemsToSupabase(snackMeal, [snackItem]);
          nextMeals = [...prev.meals, snackMeal];
          nextItems = [...prev.meal_items, snackItem];
        }

        return syncTodaySummary({
          ...prev,
          meals: nextMeals,
          meal_items: nextItems,
          hydration_logs: [...prev.hydration_logs, entry],
        });
      });

      if (shouldLogSnack) {
        showToast(
          t.hydrationUpgrade.drinkLoggedWithSnackToast(
            drinkLabel,
            calc.effective_hydration_ml,
            calc.kcal
          )
        );
      } else if (params.drinkType === 'water') {
        showToast(t.dashboard.waterLoggedToast(calc.effective_hydration_ml));
      } else {
        showToast(
          t.hydrationUpgrade.drinkLoggedToast(drinkLabel, calc.effective_hydration_ml)
        );
      }
    },
    [authUser, showToast, syncTodaySummary, t.dashboard, t.hydrationUpgrade, todayISO]
  );

  const addHydration = useCallback(
    (amountMl: number, triggerMealId: string | null = null) => {
      logBeverage({
        drinkType: 'water',
        rawAmountMl: amountMl,
        alsoLogSnackKcal: false,
        triggerMealId,
      });
    },
    [logBeverage]
  );

  const toggleHotDayToday = useCallback(() => {
    setDb((prev) => {
      const exists = prev.client_meta.hot_day_dates.includes(todayISO);
      const nextDates = exists
        ? prev.client_meta.hot_day_dates.filter((d) => d !== todayISO)
        : [...prev.client_meta.hot_day_dates, todayISO];
      return syncTodaySummary({
        ...prev,
        client_meta: {
          ...prev.client_meta,
          hot_day_dates: nextDates,
        },
      });
    });
  }, [syncTodaySummary, todayISO]);

  const updateHydrationPresets = useCallback((presets: [number, number, number]) => {
    const sanitized: [number, number, number] = [
      Math.max(50, Math.min(1500, Math.round(presets[0]))),
      Math.max(50, Math.min(1500, Math.round(presets[1]))),
      Math.max(50, Math.min(1500, Math.round(presets[2]))),
    ];
    setDb((prev) => ({
      ...prev,
      client_meta: {
        ...prev.client_meta,
        hydration_presets_ml: sanitized,
      },
    }));
  }, []);

  const setHydrationChallengeType = useCallback((type: HydrationChallengeType) => {
    setDb((prev) => ({
      ...prev,
      client_meta: {
        ...prev.client_meta,
        hydration_challenge_type: type,
      },
    }));
  }, []);

  const toggleChallengeCheckin = useCallback((dateISO: string) => {
    setDb((prev) => {
      const exists = prev.client_meta.hydration_challenge_checkins.includes(dateISO);
      const next = exists
        ? prev.client_meta.hydration_challenge_checkins.filter((d) => d !== dateISO)
        : [...prev.client_meta.hydration_challenge_checkins, dateISO];
      return {
        ...prev,
        client_meta: {
          ...prev.client_meta,
          hydration_challenge_checkins: next,
        },
      };
    });
  }, []);

  const undoLastHydration = useCallback(() => {
    setDb((prev) => {
      const todayLogs = prev.hydration_logs.filter((h) => h.logged_date === todayISO);
      if (todayLogs.length === 0) return prev;
      const lastId = todayLogs[todayLogs.length - 1].id;
      if (authUser) void deleteHydrationLogFromSupabase(lastId);
      return syncTodaySummary({
        ...prev,
        hydration_logs: prev.hydration_logs.filter((h) => h.id !== lastId),
      });
    });
    showToast(t.dashboard.waterUndoneToast);
  }, [authUser, showToast, syncTodaySummary, t.dashboard, todayISO]);

  const addMeal = useCallback(
    (payload: NewMealPayload) => {
      const mealId = makeId();
      const total_kcal = payload.items.reduce((s, it) => s + Math.round(it.kcal), 0);
      const protein_g = Number(payload.items.reduce((s, it) => s + it.protein_g, 0).toFixed(1));
      const carbs_g = Number(payload.items.reduce((s, it) => s + it.carbs_g, 0).toFixed(1));
      const fat_g = Number(payload.items.reduce((s, it) => s + it.fat_g, 0).toFixed(1));
      const fiber_g = Number(payload.items.reduce((s, it) => s + it.fiber_g, 0).toFixed(1));

      let createdMeal: Meal | null = null;
      let createdItems: MealItem[] = [];

      setDb((prev) => {
        const newMeal: Meal = {
          id: mealId,
          user_id: prev.profiles[0].id,
          meal_date: todayISO,
          meal_type: payload.meal_type,
          image_url: payload.image_url,
          scale_detected: payload.scale_detected,
          confidence: payload.confidence,
          privacy_warning: false,
          user_note: null,
          total_kcal,
          protein_g,
          carbs_g,
          fat_g,
          fiber_g,
          veggie_score: payload.veggie_score,
          high_sodium: payload.high_sodium,
          high_sugar: payload.high_sugar,
          low_veggie: payload.low_veggie,
          has_caffeine: payload.has_caffeine,
          has_alcohol: payload.has_alcohol,
          hydration_bonus_ml: payload.hydration_bonus_ml,
          coach_note: payload.coach_note,
          next_meal_suggestion: payload.next_meal_suggestion,
          created_at: new Date().toISOString(),
        };

        const newItems: MealItem[] = payload.items.map((it) => ({
          ...it,
          id: makeId(),
          meal_id: mealId,
        }));

        createdMeal = newMeal;
        createdItems = newItems;

        return syncTodaySummary({
          ...prev,
          meals: [...prev.meals, newMeal],
          meal_items: [...prev.meal_items, ...newItems],
        });
      });

      if (authUser && createdMeal) {
        const mealToSync: Meal = createdMeal;
        const itemsToSync = createdItems;
        void (async () => {
          let storagePath: string | null = null;
          if (payload.imageBlob) {
            const uploaded = await uploadMealImageToPrivateBucket({
              userId: authUser.id,
              mealId,
              blob: payload.imageBlob,
            });
            storagePath = uploaded?.storagePath ?? null;
          }
          await syncMealWithItemsToSupabase(mealToSync, itemsToSync, storagePath);
        })();
      }

      showToast(t.camera.mealSavedToast);
    },
    [authUser, showToast, syncTodaySummary, t.camera, todayISO]
  );

  const deleteMeal = useCallback(
    (mealId: string) => {
      if (authUser) void deleteMealFromSupabase(mealId);
      setDb((prev) =>
        syncTodaySummary({
          ...prev,
          meals: prev.meals.filter((m) => m.id !== mealId),
          meal_items: prev.meal_items.filter((it) => it.meal_id !== mealId),
        })
      );
    },
    [authUser, syncTodaySummary]
  );

  const quickAddToMealType = useCallback(
    (mealType: MealType, rawText: string) => {
      const parsed = parseQuickAddText(rawText, locale);
      const coachNote = parsed.is_veggie
        ? locale === 'vi'
          ? 'Tuyệt vời! Bổ sung chất xơ và rau xanh giúp tiêu hóa nhẹ nhàng hơn nhiều.'
          : 'Lovely choice! Adding greens and fiber keeps digestion smooth and steady.'
        : parsed.hydration_bonus_ml > 0
          ? locale === 'vi'
            ? `Đã ghi nhận nhanh! ReadyBy tự động cộng +${parsed.hydration_bonus_ml} ml nước để cân bằng cho bạn.`
            : `Quick-logged! ReadyBy added +${parsed.hydration_bonus_ml} ml to your water goal to keep you balanced.`
          : locale === 'vi'
            ? 'Đã ghi nhận nhanh và cập nhật vòng calo hôm nay của bạn!'
            : 'Quick-logged and synced with your daily calorie ring!';

      addMeal({
        meal_type: mealType,
        image_url: null,
        scale_detected: null,
        confidence: 'medium',
        veggie_score: parsed.is_veggie ? 4 : 2,
        high_sodium: parsed.high_sodium,
        high_sugar: parsed.high_sugar,
        low_veggie: !parsed.is_veggie,
        has_caffeine: parsed.has_caffeine,
        has_alcohol: false,
        hydration_bonus_ml: parsed.hydration_bonus_ml,
        coach_note: coachNote,
        next_meal_suggestion:
          locale === 'vi'
            ? 'Nhớ uống thêm một ngụm nước lọc và giữ nhịp ăn thoải mái nhé.'
            : 'Take a sip of water and keep your calm rhythm going.',
        items: [
          {
            name: parsed.name,
            estimated_portion: parsed.estimated_portion,
            portion_multiplier: 1.0,
            kcal: parsed.kcal,
            protein_g: parsed.protein_g,
            carbs_g: parsed.carbs_g,
            fat_g: parsed.fat_g,
            fiber_g: parsed.fiber_g,
            source: 'text_voice',
          },
        ],
      });
    },
    [addMeal, locale]
  );

  const quickAddSuggestedFood = useCallback(
    (suggestion: SmartFoodSuggestion) => {
      const coachNote =
        suggestion.reasonKey === 'fiber'
          ? locale === 'vi'
            ? 'Tuyệt vời! Bổ sung chất xơ và rau xanh giúp cơ thể nhẹ nhàng hơn hẳn.'
            : 'Lovely pick! Extra greens and fiber keep you feeling light and balanced.'
          : suggestion.reasonKey === 'protein'
            ? locale === 'vi'
              ? 'Thêm đạm nạc rất chuẩn nhịp — giúp no lâu mà vẫn giữ nhẹ calo!'
              : 'Great lean protein boost — keeps you satisfied while staying light!'
            : suggestion.reasonKey === 'hydrating'
              ? locale === 'vi'
                ? 'Món giàu nước tự nhiên giúp dịu vị mặn và tươi tỉnh hơn ngay!'
                : 'Naturally hydrating choice to refresh and balance savory meals!'
              : locale === 'vi'
                ? 'Lựa chọn siêu nhẹ bụng và vừa vặn cho phần còn lại của ngày hôm nay!'
                : 'Ultra-light, gentle choice that fits smoothly into today!';

      addMeal({
        meal_type: suggestion.meal_type,
        image_url: null,
        scale_detected: null,
        confidence: 'high',
        veggie_score: suggestion.veggie_score,
        high_sodium: false,
        high_sugar: false,
        low_veggie: suggestion.veggie_score < 3,
        has_caffeine: false,
        has_alcohol: false,
        hydration_bonus_ml: 0,
        coach_note: coachNote,
        next_meal_suggestion:
          locale === 'vi'
            ? 'Giữ nhịp nhẹ nhàng và nhấp thêm nước lọc nhé!'
            : 'Keep your calm rhythm going and enjoy a sip of water!',
        items: [
          {
            name: suggestion.name,
            estimated_portion: suggestion.portion,
            portion_multiplier: 1.0,
            kcal: suggestion.kcal,
            protein_g: suggestion.protein_g,
            carbs_g: suggestion.carbs_g,
            fat_g: suggestion.fat_g,
            fiber_g: suggestion.fiber_g,
            source: 'text_voice',
          },
        ],
      });
      showToast(t.smartSuggestions.addedToast(suggestion.name));
    },
    [addMeal, locale, showToast, t.smartSuggestions]
  );

  const addWeightLog = useCallback(
    (params: {
      weight_kg: number;
      logged_date: string;
      is_morning_fasted: boolean;
      note: string;
    }) => {
      setDb((prev) => {
        const entry: WeightLog = {
          id: makeId(),
          user_id: prev.profiles[0].id,
          logged_date: params.logged_date,
          weight_kg: Number(params.weight_kg.toFixed(1)),
          is_morning_fasted: params.is_morning_fasted,
          note: params.note.trim() ? params.note.trim() : null,
          created_at: new Date().toISOString(),
        };
        if (authUser) void syncWeightLogToSupabase(entry);
        return {
          ...prev,
          weight_logs: [...prev.weight_logs, entry],
        };
      });
      showToast(t.insights.weightSavedToast);
    },
    [authUser, showToast, t.insights]
  );

  const upsertCurrentWeight = useCallback(
    (weightKg: number) => {
      if (!Number.isFinite(weightKg) || weightKg < 25 || weightKg > 250) return;
      const rounded = Number(weightKg.toFixed(1));
      setDb((prev) => {
        const todayIdx = prev.weight_logs.findIndex(
          (w) => w.logged_date === todayISO && w.is_morning_fasted
        );
        let nextWeights: WeightLog[];
        if (todayIdx >= 0) {
          const updated: WeightLog = {
            ...prev.weight_logs[todayIdx],
            weight_kg: rounded,
          };
          if (authUser) void syncWeightLogToSupabase(updated);
          nextWeights = prev.weight_logs.map((w, i) => (i === todayIdx ? updated : w));
        } else {
          const entry: WeightLog = {
            id: makeId(),
            user_id: prev.profiles[0].id,
            logged_date: todayISO,
            weight_kg: rounded,
            is_morning_fasted: true,
            note:
              prev.profiles[0].locale === 'vi'
                ? 'Cập nhật từ Thông tin cơ thể'
                : 'Updated from Body Metrics',
            created_at: new Date().toISOString(),
          };
          if (authUser) void syncWeightLogToSupabase(entry);
          nextWeights = [...prev.weight_logs, entry];
        }
        return {
          ...prev,
          weight_logs: nextWeights,
        };
      });
    },
    [authUser, todayISO]
  );

  const setHydrationRemindersEnabled = useCallback((enabled: boolean) => {
    setDb((prev) => ({
      ...prev,
      client_meta: { ...prev.client_meta, hydration_reminders_enabled: enabled },
    }));
  }, []);

  const setWorkEndMinute = useCallback((minute: number) => {
    setDb((prev) => ({
      ...prev,
      client_meta: { ...prev.client_meta, work_end_minute: minute },
    }));
  }, []);

  const exportUserData = useCallback(() => {
    exportDatabaseAsJson(db);
    showToast(t.profile.exportSuccess);
  }, [db, showToast, t.profile]);

  const resetDemo = useCallback(() => {
    const fresh = resetDatabaseToDemo(locale);
    setDb(fresh);
    showToast(t.profile.resetConfirm);
  }, [locale, showToast, t.profile]);

  const todayMeals = useMemo(
    () =>
      db.meals
        .filter((m) => m.meal_date === todayISO)
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [db.meals, todayISO]
  );

  const todayHydrationLogs = useMemo(
    () => db.hydration_logs.filter((h) => h.logged_date === todayISO),
    [db.hydration_logs, todayISO]
  );

  const todaySummary = useMemo(() => {
    const found = db.daily_summaries.find((s) => s.summary_date === todayISO);
    if (found) return found;
    return computeDailySummaryForDate({
      userId: profile.id,
      dateISO: todayISO,
      profile,
      goal: activeGoal,
      meals: db.meals,
      hydrationLogs: db.hydration_logs,
      locale,
      hotDayBonusMl: isHotDayToday ? 300 : 0,
    });
  }, [
    activeGoal,
    db.daily_summaries,
    db.hydration_logs,
    db.meals,
    isHotDayToday,
    locale,
    profile,
    todayISO,
  ]);

  const last7Summaries = useMemo(() => {
    const days: DailySummary[] = [];
    for (let offset = -6; offset <= 0; offset++) {
      const iso = getOffsetDateISO(offset);
      const found = db.daily_summaries.find((s) => s.summary_date === iso);
      const hasRealMealsForDay = db.meals.some((m) => m.meal_date === iso);

      if (found) {
        if (offset < 0 && !hasRealMealsForDay) {
          days.push(scaleDemoHistoricalSummary(found, activeGoal, offset));
        } else {
          days.push(found);
        }
      } else {
        days.push({
          user_id: profile.id,
          summary_date: iso,
          total_kcal: 0,
          protein_g: 0,
          carbs_g: 0,
          fat_g: 0,
          fiber_g: 0,
          water_target_ml: profile.base_water_ml,
          water_logged_ml: 0,
          avg_veggie_score: null,
          rebalance_note: null,
        });
      }
    }
    return days;
  }, [activeGoal, db.daily_summaries, db.meals, profile.base_water_ml, profile.id]);

  const getMealItems = useCallback(
    (mealId: string) => db.meal_items.filter((it) => it.meal_id === mealId),
    [db.meal_items]
  );

  const effectiveAuthUser = useMemo(() => {
    if (authUser) return authUser;
    if (db.client_meta.auth_mode === 'authenticated' && db.client_meta.mock_auth_email) {
      return { id: profile.id, email: db.client_meta.mock_auth_email };
    }
    return null;
  }, [authUser, db.client_meta.auth_mode, db.client_meta.mock_auth_email, profile.id]);

  const effectiveAuthMode: AuthMode = effectiveAuthUser
    ? 'authenticated'
    : db.client_meta.auth_mode;

  const cloudSync = useMemo<CloudSyncState>(
    () => ({
      isSupabaseConfigured,
      authUser: effectiveAuthUser,
      authMode: effectiveAuthMode,
      isGuest: effectiveAuthMode === 'guest',
      syncStatus,
      signInWithGoogle,
      signInWithPassword,
      signUpWithPassword,
      resetPassword,
      continueAsGuest,
      signOut,
      deleteAccountAndData,
      syncNow,
    }),
    [
      continueAsGuest,
      deleteAccountAndData,
      effectiveAuthMode,
      effectiveAuthUser,
      resetPassword,
      signInWithGoogle,
      signInWithPassword,
      signOut,
      signUpWithPassword,
      syncNow,
      syncStatus,
    ]
  );

  const value: ReadyByContextValue = {
    db,
    profile,
    activeGoal,
    todayISO,
    todaySummary,
    todayMeals,
    getMealItems,
    todayHydrationLogs,
    last7Summaries,
    weightLogs: db.weight_logs,
    locale,
    t,
    setLocale,
    activeTab,
    setActiveTab,
    showOnboarding,
    setShowOnboarding,
    cameraOpen,
    setCameraOpen,
    hydrationSheetOpen,
    hydrationSheetTab,
    openHydrationSheet,
    closeHydrationSheet,
    recalibrateModalOpen,
    setRecalibrateModalOpen,
    toastMessage,
    showToast,
    cloudSync,
    updateProfile,
    updateGoal,
    completeOnboarding,
    skipOnboardingToDemo,
    saveHandCalibration,
    addHydration,
    logBeverage,
    undoLastHydration,
    isHotDayToday,
    toggleHotDayToday,
    hydrationPresetsMl,
    updateHydrationPresets,
    setHydrationChallengeType,
    toggleChallengeCheckin,
    addMeal,
    deleteMeal,
    quickAddToMealType,
    quickAddSuggestedFood,
    addWeightLog,
    upsertCurrentWeight,
    setHydrationRemindersEnabled,
    setWorkEndMinute,
    exportUserData,
    resetDemo,
  };

  return <ReadyByContext.Provider value={value}>{children}</ReadyByContext.Provider>;
};

export function useReadyBy(): ReadyByContextValue {
  const ctx = useContext(ReadyByContext);
  if (!ctx) {
    throw new Error('useReadyBy must be used inside ReadyByProvider');
  }
  return ctx;
}
