import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { CALIBRATION_OBJECTS } from '../i18n/translations';
import type {
  CalibrationRef,
  ConfidenceLevel,
  Locale,
  ScaleDetected,
} from '../types/database';

export interface VisionClarificationOption {
  label: string;
  kcal_delta: number;
  fat_delta?: number;
  carbs_delta?: number;
  protein_delta?: number;
  hydration_delta_ml?: number;
}

export interface VisionClarificationQuestion {
  id: string;
  question: string;
  defaultIndex: number;
  options: VisionClarificationOption[];
}

export interface VisionMealItem {
  id: string;
  name: string;
  estimated_portion: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
}

export interface VisionMealAnalysisResult {
  source: 'gemini_vision' | 'local_demo';
  privacy_warning: boolean;
  scale_detected: ScaleDetected | null;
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
  items: VisionMealItem[];
  clarification_questions: VisionClarificationQuestion[];
  coach_note: string;
  next_meal_suggestion: string;
}

export interface VisionHandCalibrationResult {
  source: 'gemini_vision' | 'local_demo';
  privacy_warning: boolean;
  fist_width_mm: number;
  fist_length_mm: number;
  confidence: ConfidenceLevel;
}

function clampVeggieScore(n: unknown): 1 | 2 | 3 | 4 | 5 {
  const num = Number(n);
  if (!Number.isFinite(num)) return 3;
  return Math.max(1, Math.min(5, Math.round(num))) as 1 | 2 | 3 | 4 | 5;
}

export async function analyzeMealPhotoWithGemini(params: {
  imageBase64: string;
  mimeType: string;
  locale: Locale;
  mode: 'precision' | 'quick';
  fistWidthMm: number | null;
  fistLengthMm: number | null;
}): Promise<VisionMealAnalysisResult | null> {
  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  try {
    const { data, error } = await supabase.functions.invoke('analyze-meal', {
      body: {
        action: 'analyze_meal',
        imageBase64: params.imageBase64,
        mimeType: params.mimeType,
        locale: params.locale,
        mode: params.mode,
        fistWidthMm: params.fistWidthMm,
        fistLengthMm: params.fistLengthMm,
      },
    });

    if (error || !data) {
      console.warn('[ReadyBy Vision] Falling back to local demo mode:', error?.message);
      return null;
    }

    if (data.privacy_warning) {
      return {
        source: 'gemini_vision',
        privacy_warning: true,
        scale_detected: null,
        confidence: 'low',
        veggie_score: 3,
        flags: {
          high_sodium: false,
          high_sugar: false,
          low_veggie: false,
          has_caffeine: false,
          has_alcohol: false,
        },
        hydration_bonus_ml: 0,
        items: [],
        clarification_questions: [],
        coach_note: '',
        next_meal_suggestion: '',
      };
    }

    const rawItems = Array.isArray(data.items) ? data.items : [];
    const items: VisionMealItem[] = rawItems.map(
      (it: Record<string, unknown>, idx: number) => ({
        id: `gem-item-${idx}-${Date.now()}`,
        name: String(it.name ?? 'Món ăn'),
        estimated_portion: String(it.estimated_portion ?? '1 phần'),
        kcal: Math.max(0, Math.round(Number(it.kcal) || 0)),
        protein_g: Math.max(0, Number((Number(it.protein_g) || 0).toFixed(1))),
        carbs_g: Math.max(0, Number((Number(it.carbs_g) || 0).toFixed(1))),
        fat_g: Math.max(0, Number((Number(it.fat_g) || 0).toFixed(1))),
        fiber_g: Math.max(0, Number((Number(it.fiber_g) || 0).toFixed(1))),
      })
    );

    if (items.length === 0) return null;

    const rawQuestions = Array.isArray(data.clarification_questions)
      ? data.clarification_questions
      : [];
    const clarification_questions: VisionClarificationQuestion[] = rawQuestions
      .slice(0, 2)
      .map((q: Record<string, unknown>, qIdx: number) => ({
        id: String(q.id ?? `q-${qIdx}`),
        question: String(q.question ?? ''),
        defaultIndex: typeof q.defaultIndex === 'number' ? q.defaultIndex : 1,
        options: Array.isArray(q.options)
          ? q.options.slice(0, 3).map((opt: Record<string, unknown>) => ({
              label: String(opt.label ?? ''),
              kcal_delta: Math.round(Number(opt.kcal_delta) || 0),
              fat_delta: typeof opt.fat_delta === 'number' ? opt.fat_delta : 0,
              carbs_delta: typeof opt.carbs_delta === 'number' ? opt.carbs_delta : 0,
              protein_delta: typeof opt.protein_delta === 'number' ? opt.protein_delta : 0,
              hydration_delta_ml:
                typeof opt.hydration_delta_ml === 'number' ? opt.hydration_delta_ml : 0,
            }))
          : [],
      }))
      .filter((q: VisionClarificationQuestion) => q.question && q.options.length > 0);

    return {
      source: 'gemini_vision',
      privacy_warning: false,
      scale_detected: (data.scale_detected as ScaleDetected | null) ?? null,
      confidence:
        data.confidence === 'high' || data.confidence === 'low' ? data.confidence : 'medium',
      veggie_score: clampVeggieScore(data.meal_summary?.veggie_score),
      flags: {
        high_sodium: Boolean(data.flags?.high_sodium),
        high_sugar: Boolean(data.flags?.high_sugar),
        low_veggie: Boolean(data.flags?.low_veggie),
        has_caffeine: Boolean(data.flags?.has_caffeine),
        has_alcohol: Boolean(data.flags?.has_alcohol),
      },
      hydration_bonus_ml: Math.max(0, Math.round(Number(data.hydration_bonus_ml) || 0)),
      items,
      clarification_questions,
      coach_note: String(data.coach_note ?? ''),
      next_meal_suggestion: String(data.next_meal_suggestion ?? ''),
    };
  } catch (err) {
    console.warn('[ReadyBy Vision] Edge Function error, falling back to local demo:', err);
    return null;
  }
}

export async function calibrateHandWithGemini(params: {
  imageBase64: string;
  mimeType: string;
  referenceObject: CalibrationRef;
  locale: Locale;
}): Promise<VisionHandCalibrationResult> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('analyze-meal', {
        body: {
          action: 'calibrate_hand',
          imageBase64: params.imageBase64,
          mimeType: params.mimeType,
          referenceObject: params.referenceObject,
          locale: params.locale,
        },
      });
      if (!error && data) {
        if (data.privacy_warning) {
          return {
            source: 'gemini_vision',
            privacy_warning: true,
            fist_width_mm: 0,
            fist_length_mm: 0,
            confidence: 'low',
          };
        }
        const width = Number(data.fist_width_mm);
        const length = Number(data.fist_length_mm);
        if (width >= 55 && width <= 120 && length >= 65 && length <= 140) {
          return {
            source: 'gemini_vision',
            privacy_warning: false,
            fist_width_mm: Number(width.toFixed(1)),
            fist_length_mm: Number(length.toFixed(1)),
            confidence: data.confidence === 'high' ? 'high' : 'medium',
          };
        }
      }
    } catch (err) {
      console.warn('[ReadyBy Calibration] Falling back to local calibration:', err);
    }
  }

  // Graceful local demo simulation
  const sample = CALIBRATION_OBJECTS[params.referenceObject].sampleFist;
  const jitterW = Math.round((Math.random() * 1.4 - 0.7) * 2) / 2;
  const jitterL = Math.round((Math.random() * 1.6 - 0.8) * 2) / 2;
  return {
    source: 'local_demo',
    privacy_warning: false,
    fist_width_mm: Number((sample.width_mm + jitterW).toFixed(1)),
    fist_length_mm: Number((sample.length_mm + jitterL).toFixed(1)),
    confidence: 'high',
  };
}
