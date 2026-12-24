import { createInitialSeedDatabase, SEED_VERSION } from '../data/mockSeed';
import type { Locale, ReadyByDatabase } from '../types/database';

const DB_STORAGE_KEY = 'readyby_db_v1';
const LOCALE_STORAGE_KEY = 'readyby_locale';

export function loadSavedLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored === 'vi' || stored === 'en') {
      return stored;
    }
  } catch {
    // ignore storage access errors
  }
  return 'vi';
}

export function saveLocalePreference(locale: Locale): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore
  }
}

export function loadDatabase(): ReadyByDatabase {
  const preferredLocale = loadSavedLocale();
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ReadyByDatabase;
      if (
        parsed &&
        Array.isArray(parsed.profiles) &&
        parsed.profiles.length > 0 &&
        Array.isArray(parsed.countdown_goals) &&
        parsed.countdown_goals.length > 0 &&
        parsed.client_meta?.seed_version === SEED_VERSION
      ) {
        parsed.profiles[0].locale = preferredLocale;
        parsed.profiles[0].biological_sex =
          parsed.profiles[0].biological_sex ?? 'unspecified';
        const inferredAuthMode =
          parsed.client_meta.auth_mode ??
          (parsed.client_meta.onboarding_completed ? 'guest' : 'unauthenticated');
        parsed.client_meta = {
          auth_mode: inferredAuthMode,
          mock_auth_email: parsed.client_meta.mock_auth_email ?? null,
          mock_auth_provider: parsed.client_meta.mock_auth_provider ?? null,
          onboarding_completed: parsed.client_meta.onboarding_completed ?? false,
          hydration_reminders_enabled: parsed.client_meta.hydration_reminders_enabled ?? true,
          work_end_minute: parsed.client_meta.work_end_minute ?? 30,
          seed_version: SEED_VERSION,
          hydration_presets_ml:
            Array.isArray(parsed.client_meta.hydration_presets_ml) &&
            parsed.client_meta.hydration_presets_ml.length === 3
              ? parsed.client_meta.hydration_presets_ml
              : [100, 250, 500],
          hot_day_dates: Array.isArray(parsed.client_meta.hot_day_dates)
            ? parsed.client_meta.hot_day_dates
            : [],
          hydration_challenge_type:
            parsed.client_meta.hydration_challenge_type ?? 'hydration_streak',
          hydration_challenge_checkins: Array.isArray(
            parsed.client_meta.hydration_challenge_checkins
          )
            ? parsed.client_meta.hydration_challenge_checkins
            : [],
        };
        parsed.hydration_logs = (parsed.hydration_logs ?? []).map((h) => ({
          ...h,
          drink_type: h.drink_type ?? 'water',
          hydration_ratio: h.hydration_ratio ?? 1.0,
          raw_amount_ml: h.raw_amount_ml ?? h.amount_ml,
        }));
        return parsed;
      }
    }
  } catch {
    // fallback to clean seed
  }
  const seeded = createInitialSeedDatabase(preferredLocale);
  saveDatabase(seeded);
  return seeded;
}

export function saveDatabase(db: ReadyByDatabase): void {
  try {
    window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

export function resetDatabaseToDemo(locale: Locale): ReadyByDatabase {
  const fresh = createInitialSeedDatabase(locale);
  fresh.client_meta.auth_mode = 'guest';
  fresh.client_meta.onboarding_completed = true;
  saveDatabase(fresh);
  return fresh;
}

export function clearAllLocalData(locale: Locale): ReadyByDatabase {
  try {
    window.localStorage.removeItem(DB_STORAGE_KEY);
  } catch {
    // ignore
  }
  const clean = createInitialSeedDatabase(locale);
  clean.client_meta.auth_mode = 'unauthenticated';
  clean.client_meta.onboarding_completed = false;
  clean.client_meta.mock_auth_email = null;
  clean.client_meta.mock_auth_provider = null;
  saveDatabase(clean);
  return clean;
}

export function exportDatabaseAsJson(db: ReadyByDatabase): void {
  const payload = {
    exported_at: new Date().toISOString(),
    schema_version: 'readyby_mvp_v1',
    tables: {
      profiles: db.profiles,
      countdown_goals: db.countdown_goals,
      weight_logs: db.weight_logs,
      meals: db.meals,
      meal_items: db.meal_items,
      hydration_logs: db.hydration_logs,
      daily_summaries: db.daily_summaries,
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `readyby-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
