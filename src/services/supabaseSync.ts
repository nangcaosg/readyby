import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  CountdownGoal,
  DailySummary,
  HydrationLog,
  Meal,
  MealItem,
  Profile,
  ReadyByDatabase,
  WeightLog,
} from '../types/database';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function uploadMealImageToPrivateBucket(params: {
  userId: string;
  mealId: string;
  blob: Blob;
}): Promise<{ storagePath: string; signedUrl: string | null } | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const storagePath = `${params.userId}/${params.mealId}.jpg`;
  const { error } = await supabase.storage
    .from('meal-images')
    .upload(storagePath, params.blob, {
      contentType: 'image/jpeg',
      upsert: true,
    });
  if (error) {
    console.warn('[ReadyBy Storage] Meal image upload failed:', error.message);
    return null;
  }
  const { data: signed } = await supabase.storage
    .from('meal-images')
    .createSignedUrl(storagePath, 60 * 60);
  return {
    storagePath,
    signedUrl: signed?.signedUrl ?? null,
  };
}

export async function fetchUserDatabaseFromSupabase(
  userId: string,
  fallbackDb: ReadyByDatabase
): Promise<ReadyByDatabase | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const client = supabase;

  const [
    profileRes,
    goalsRes,
    weightsRes,
    mealsRes,
    hydrationRes,
    summariesRes,
  ] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    client
      .from('countdown_goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    client
      .from('weight_logs')
      .select('*')
      .eq('user_id', userId)
      .order('logged_date', { ascending: true }),
    client
      .from('meals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    client
      .from('hydration_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    client
      .from('daily_summaries')
      .select('*')
      .eq('user_id', userId)
      .order('summary_date', { ascending: true }),
  ]);

  if (profileRes.error) {
    console.warn('[ReadyBy Sync] Failed fetching profile:', profileRes.error.message);
    return null;
  }

  const remoteMeals = (mealsRes.data ?? []) as Meal[];
  const mealIds = remoteMeals.map((m) => m.id);
  let remoteItems: MealItem[] = [];
  if (mealIds.length > 0) {
    const itemsRes = await client
      .from('meal_items')
      .select('*')
      .in('meal_id', mealIds);
    remoteItems = (itemsRes.data ?? []) as MealItem[];
  }

  // Hydrate private storage paths into temporary signed URLs
  const hydratedMeals = await Promise.all(
    remoteMeals.map(async (meal) => {
      if (meal.image_url && !meal.image_url.startsWith('http') && !meal.image_url.startsWith('data:')) {
        const { data: signed } = await client.storage
          .from('meal-images')
          .createSignedUrl(meal.image_url, 60 * 60);
        if (signed?.signedUrl) {
          return { ...meal, image_url: signed.signedUrl };
        }
      }
      return meal;
    })
  );

  const remoteProfile = profileRes.data as Profile | null;
  const remoteGoals = (goalsRes.data ?? []) as CountdownGoal[];

  // If brand-new cloud user has no goal yet, seed their profile + default goal cleanly
  if (!remoteProfile || remoteGoals.length === 0) {
    const initialProfile: Profile = {
      ...(remoteProfile ?? fallbackDb.profiles[0]),
      id: userId,
      biological_sex: remoteProfile?.biological_sex ?? fallbackDb.profiles[0].biological_sex ?? 'unspecified',
    };
    const initialGoal: CountdownGoal = {
      ...fallbackDb.countdown_goals[0],
      id: generateUuid(),
      user_id: userId,
    };
    await syncProfileToSupabase(initialProfile);
    await syncGoalToSupabase(initialGoal);
    return {
      ...fallbackDb,
      profiles: [initialProfile],
      countdown_goals: [initialGoal],
      weight_logs: (weightsRes.data ?? []) as WeightLog[],
      meals: hydratedMeals,
      meal_items: remoteItems,
      hydration_logs: (hydrationRes.data ?? []) as HydrationLog[],
      daily_summaries: (summariesRes.data ?? []) as DailySummary[],
      client_meta: {
        ...fallbackDb.client_meta,
        onboarding_completed: true,
      },
    };
  }

  return {
    profiles: [
      {
        ...remoteProfile,
        biological_sex: remoteProfile.biological_sex ?? 'unspecified',
      },
    ],
    countdown_goals: remoteGoals,
    weight_logs: (weightsRes.data ?? []) as WeightLog[],
    meals: hydratedMeals,
    meal_items: remoteItems,
    hydration_logs: ((hydrationRes.data ?? []) as HydrationLog[]).map((h) => ({
      ...h,
      drink_type: h.drink_type ?? 'water',
      hydration_ratio: h.hydration_ratio ?? 1.0,
      raw_amount_ml: h.raw_amount_ml ?? h.amount_ml,
    })),
    daily_summaries: (summariesRes.data ?? []) as DailySummary[],
    client_meta: {
      ...fallbackDb.client_meta,
      onboarding_completed: true,
    },
  };
}

export async function syncProfileToSupabase(profile: Profile): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isValidUuid(profile.id)) return;
  const { error } = await supabase.from('profiles').upsert(profile, { onConflict: 'id' });
  if (error) console.warn('[ReadyBy Sync] profiles upsert:', error.message);
}

export async function syncGoalToSupabase(goal: CountdownGoal): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isValidUuid(goal.id) || !isValidUuid(goal.user_id)) {
    return;
  }
  const { error } = await supabase.from('countdown_goals').upsert(goal, { onConflict: 'id' });
  if (error) console.warn('[ReadyBy Sync] countdown_goals upsert:', error.message);
}

export async function syncMealWithItemsToSupabase(
  meal: Meal,
  items: MealItem[],
  storagePathOverride?: string | null
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isValidUuid(meal.id) || !isValidUuid(meal.user_id)) {
    return;
  }
  const mealRow: Meal = {
    ...meal,
    // Store private bucket path rather than huge inline data URLs
    image_url:
      storagePathOverride ??
      (meal.image_url && !meal.image_url.startsWith('data:') ? meal.image_url : null),
  };
  const { error: mealErr } = await supabase.from('meals').upsert(mealRow, { onConflict: 'id' });
  if (mealErr) {
    console.warn('[ReadyBy Sync] meals upsert:', mealErr.message);
    return;
  }
  const validItems = items.filter((it) => isValidUuid(it.id));
  if (validItems.length > 0) {
    const { error: itemsErr } = await supabase
      .from('meal_items')
      .upsert(validItems, { onConflict: 'id' });
    if (itemsErr) console.warn('[ReadyBy Sync] meal_items upsert:', itemsErr.message);
  }
}

export async function deleteMealFromSupabase(mealId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isValidUuid(mealId)) return;
  const { error } = await supabase.from('meals').delete().eq('id', mealId);
  if (error) console.warn('[ReadyBy Sync] meals delete:', error.message);
}

export async function syncHydrationLogToSupabase(log: HydrationLog): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isValidUuid(log.id) || !isValidUuid(log.user_id)) {
    return;
  }
  const { error } = await supabase.from('hydration_logs').upsert(
    {
      ...log,
      trigger_meal_id:
        log.trigger_meal_id && isValidUuid(log.trigger_meal_id) ? log.trigger_meal_id : null,
    },
    { onConflict: 'id' }
  );
  if (error) console.warn('[ReadyBy Sync] hydration_logs upsert:', error.message);
}

export async function deleteHydrationLogFromSupabase(logId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isValidUuid(logId)) return;
  const { error } = await supabase.from('hydration_logs').delete().eq('id', logId);
  if (error) console.warn('[ReadyBy Sync] hydration_logs delete:', error.message);
}

export async function syncWeightLogToSupabase(log: WeightLog): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isValidUuid(log.id) || !isValidUuid(log.user_id)) {
    return;
  }
  const { error } = await supabase.from('weight_logs').upsert(log, { onConflict: 'id' });
  if (error) console.warn('[ReadyBy Sync] weight_logs upsert:', error.message);
}

export async function syncDailySummaryToSupabase(summary: DailySummary): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isValidUuid(summary.user_id)) return;
  const { error } = await supabase
    .from('daily_summaries')
    .upsert(summary, { onConflict: 'user_id,summary_date' });
  if (error) console.warn('[ReadyBy Sync] daily_summaries upsert:', error.message);
}

/**
 * Deletes all user-owned data across the 7 ReadyBy tables and removes
 * user meal photos from the private `meal-images` storage bucket.
 */
export async function deleteAllUserDataFromSupabase(userId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isValidUuid(userId)) return;
  const client = supabase;

  // 1. Delete private meal photos under `{userId}/`
  try {
    const { data: files } = await client.storage.from('meal-images').list(userId, { limit: 500 });
    if (files && files.length > 0) {
      const paths = files.map((f) => `${userId}/${f.name}`);
      await client.storage.from('meal-images').remove(paths);
    }
  } catch (err) {
    console.warn('[ReadyBy Storage] Cleanup skipped:', err);
  }

  // 2. Delete child tables first, then profile (meals cascade meal_items)
  await Promise.allSettled([
    client.from('hydration_logs').delete().eq('user_id', userId),
    client.from('meals').delete().eq('user_id', userId),
    client.from('weight_logs').delete().eq('user_id', userId),
    client.from('daily_summaries').delete().eq('user_id', userId),
    client.from('countdown_goals').delete().eq('user_id', userId),
  ]);
  await client.from('profiles').delete().eq('id', userId);
}
