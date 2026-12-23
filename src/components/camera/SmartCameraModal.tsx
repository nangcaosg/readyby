import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Droplets,
  Leaf,
  Mic,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import { CAMERA_MEAL_PRESETS } from '../../data/mockSeed';
import { compressImageForUpload } from '../../services/imageCompressor';
import { parseQuickAddText } from '../../services/nutritionEngine';
import {
  analyzeMealPhotoWithGemini,
  type VisionClarificationQuestion,
  type VisionMealAnalysisResult,
} from '../../services/visionService';
import type { CameraMealPreset, MealItemSource, MealType } from '../../types/database';
import { formatNumber } from '../../utils/formatters';
import { ClosedFistIcon } from '../shared/ClosedFistIcon';

type CameraMode = 'precision' | 'quick';
type CameraPhase = 'capture' | 'analyzing' | 'privacy_warning' | 'result';

interface DraftMealItem {
  id: string;
  name: string;
  estimated_portion: string;
  baseKcal: number;
  baseProtein: number;
  baseCarbs: number;
  baseFat: number;
  baseFiber: number;
  multiplier: number;
  source: MealItemSource;
}

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const SmartCameraModal: React.FC = () => {
  const {
    cameraOpen,
    setCameraOpen,
    setRecalibrateModalOpen,
    profile,
    addMeal,
    locale,
    t,
  } = useReadyBy();

  const [mode, setMode] = useState<CameraMode>('precision');
  const [phase, setPhase] = useState<CameraPhase>('capture');
  const [analyzeStep, setAnalyzeStep] = useState<1 | 2 | 3>(1);
  const [selectedPreset, setSelectedPreset] = useState<CameraMealPreset>(CAMERA_MEAL_PRESETS[0]);
  const [liveResult, setLiveResult] = useState<VisionMealAnalysisResult | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string>(CAMERA_MEAL_PRESETS[0].image_url);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [draftItems, setDraftItems] = useState<DraftMealItem[]>([]);
  const [clarificationAnswers, setClarificationAnswers] = useState<Record<string, number>>({});
  const [addonText, setAddonText] = useState('');
  const [extraHydrationMl, setExtraHydrationMl] = useState(0);
  const [extraFlags, setExtraFlags] = useState({
    high_sodium: false,
    high_sugar: false,
    has_caffeine: false,
  });
  const [listeningVoice, setListeningVoice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const resetModal = () => {
    clearTimers();
    setPhase('capture');
    setAnalyzeStep(1);
    setLiveResult(null);
    setCapturedBlob(null);
    setAddonText('');
    setExtraHydrationMl(0);
    setExtraFlags({ high_sodium: false, high_sugar: false, has_caffeine: false });
  };

  const handleClose = () => {
    resetModal();
    setCameraOpen(false);
  };

  const applyPresetToDraft = (preset: CameraMealPreset) => {
    setLiveResult(null);
    const items: DraftMealItem[] = preset.items.map((it) => ({
      id: it.id,
      name: it.name[locale],
      estimated_portion: it.estimated_portion[locale],
      baseKcal: it.kcal,
      baseProtein: it.protein_g,
      baseCarbs: it.carbs_g,
      baseFat: it.fat_g,
      baseFiber: it.fiber_g,
      multiplier: 1.0,
      source: 'photo',
    }));
    const defaultAnswers: Record<string, number> = {};
    preset.clarification_questions.forEach((q) => {
      defaultAnswers[q.id] = q.defaultIndex;
    });
    setDraftItems(items);
    setClarificationAnswers(defaultAnswers);
    setPhase('result');
  };

  const startAnalysis = (
    preset: CameraMealPreset,
    imageUrlOverride?: string,
    simulatePrivacyBlock = false
  ) => {
    clearTimers();
    setSelectedPreset(preset);
    setLiveResult(null);
    setCapturedBlob(null);
    setPreviewImageUrl(imageUrlOverride ?? preset.image_url);
    setMealType(preset.meal_type);
    setExtraHydrationMl(0);
    setExtraFlags({ high_sodium: false, high_sugar: false, has_caffeine: false });
    setAddonText('');
    setAnalyzeStep(1);
    setPhase('analyzing');

    const t1 = window.setTimeout(() => setAnalyzeStep(2), 450);
    const t2 = window.setTimeout(() => {
      if (simulatePrivacyBlock) {
        setPhase('privacy_warning');
        return;
      }
      setAnalyzeStep(3);
    }, 950);
    const t3 = window.setTimeout(() => {
      if (simulatePrivacyBlock) return;
      applyPresetToDraft(preset);
    }, 1500);

    timersRef.current = [t1, t2, t3];
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    clearTimers();
    setExtraHydrationMl(0);
    setExtraFlags({ high_sodium: false, high_sugar: false, has_caffeine: false });
    setAddonText('');
    setAnalyzeStep(1);
    setPhase('analyzing');

    try {
      const compressed = await compressImageForUpload(file, 800, 0.8);
      setPreviewImageUrl(compressed.dataUrl);
      setCapturedBlob(compressed.blob);
      setAnalyzeStep(2);

      const visionResult = await analyzeMealPhotoWithGemini({
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
        locale,
        mode,
        fistWidthMm: profile.fist_width_mm,
        fistLengthMm: profile.fist_length_mm,
      });

      if (visionResult) {
        if (visionResult.privacy_warning) {
          setCapturedBlob(null);
          setPhase('privacy_warning');
          return;
        }
        setAnalyzeStep(3);
        setLiveResult(visionResult);
        const items: DraftMealItem[] = visionResult.items.map((it) => ({
          id: it.id,
          name: it.name,
          estimated_portion: it.estimated_portion,
          baseKcal: it.kcal,
          baseProtein: it.protein_g,
          baseCarbs: it.carbs_g,
          baseFat: it.fat_g,
          baseFiber: it.fiber_g,
          multiplier: 1.0,
          source: 'photo',
        }));
        const defaultAnswers: Record<string, number> = {};
        visionResult.clarification_questions.forEach((q) => {
          defaultAnswers[q.id] = q.defaultIndex;
        });
        setDraftItems(items);
        setClarificationAnswers(defaultAnswers);
        setPhase('result');
        return;
      }

      // Fallback cleanly to local demo preset when Supabase/Gemini is not yet configured
      setAnalyzeStep(3);
      setSelectedPreset(CAMERA_MEAL_PRESETS[0]);
      applyPresetToDraft(CAMERA_MEAL_PRESETS[0]);
    } catch {
      startAnalysis(CAMERA_MEAL_PRESETS[0]);
    }
  };

  // Unified clarification questions (live Gemini Vision OR local preset)
  const activeQuestions: VisionClarificationQuestion[] = useMemo(() => {
    if (liveResult) return liveResult.clarification_questions;
    return selectedPreset.clarification_questions.map((q) => ({
      id: q.id,
      question: q.question[locale],
      defaultIndex: q.defaultIndex,
      options: q.options.map((o) => ({
        label: o.label[locale],
        kcal_delta: o.kcal_delta,
        fat_delta: o.fat_delta,
        carbs_delta: o.carbs_delta,
        protein_delta: o.protein_delta,
        hydration_delta_ml: o.hydration_delta_ml,
      })),
    }));
  }, [liveResult, locale, selectedPreset]);

  const baseHydrationBonus = liveResult
    ? liveResult.hydration_bonus_ml
    : selectedPreset.hydration_bonus_ml;

  // Compute live dynamic totals from items + portion sliders + clarification deltas
  const totals = useMemo(() => {
    let kcal = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let fiber = 0;

    draftItems.forEach((it) => {
      kcal += it.baseKcal * it.multiplier;
      protein += it.baseProtein * it.multiplier;
      carbs += it.baseCarbs * it.multiplier;
      fat += it.baseFat * it.multiplier;
      fiber += it.baseFiber * it.multiplier;
    });

    let hydrationBonus = baseHydrationBonus + extraHydrationMl;

    activeQuestions.forEach((q) => {
      const idx = clarificationAnswers[q.id] ?? q.defaultIndex;
      const opt = q.options[idx];
      if (!opt) return;
      kcal += opt.kcal_delta;
      protein += opt.protein_delta ?? 0;
      carbs += opt.carbs_delta ?? 0;
      fat += opt.fat_delta ?? 0;
      hydrationBonus += opt.hydration_delta_ml ?? 0;
    });

    return {
      kcal: Math.max(0, Math.round(kcal)),
      protein_g: Math.max(0, Number(protein.toFixed(1))),
      carbs_g: Math.max(0, Number(carbs.toFixed(1))),
      fat_g: Math.max(0, Number(fat.toFixed(1))),
      fiber_g: Math.max(0, Number(fiber.toFixed(1))),
      hydration_bonus_ml: Math.max(0, hydrationBonus),
    };
  }, [activeQuestions, baseHydrationBonus, clarificationAnswers, draftItems, extraHydrationMl]);

  const handleAddAddon = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!addonText.trim()) return;
    const parsed = parseQuickAddText(addonText, locale);
    setDraftItems((prev) => [
      ...prev,
      {
        id: `addon-${Date.now()}`,
        name: parsed.name,
        estimated_portion: parsed.estimated_portion,
        baseKcal: parsed.kcal,
        baseProtein: parsed.protein_g,
        baseCarbs: parsed.carbs_g,
        baseFat: parsed.fat_g,
        baseFiber: parsed.fiber_g,
        multiplier: 1.0,
        source: 'text_voice',
      },
    ]);
    if (parsed.hydration_bonus_ml > 0) {
      setExtraHydrationMl((v) => v + parsed.hydration_bonus_ml);
    }
    setExtraFlags((prev) => ({
      high_sodium: prev.high_sodium || parsed.high_sodium,
      high_sugar: prev.high_sugar || parsed.high_sugar,
      has_caffeine: prev.has_caffeine || parsed.has_caffeine,
    }));
    setAddonText('');
  };

  const handleVoiceSim = () => {
    setListeningVoice(true);
    window.setTimeout(() => {
      setAddonText(locale === 'vi' ? '1 lát bánh mì sandwich' : '1 slice sandwich bread');
      setListeningVoice(false);
    }, 800);
  };

  const handleSaveMeal = () => {
    // Build final meal_items including any non-zero clarification delta as a transparent clarification row
    const finalItems = draftItems.map((it) => ({
      name: it.name,
      estimated_portion:
        it.multiplier !== 1
          ? `${it.estimated_portion} × ${it.multiplier.toFixed(1)}x`
          : it.estimated_portion,
      portion_multiplier: it.multiplier,
      kcal: Math.round(it.baseKcal * it.multiplier),
      protein_g: Number((it.baseProtein * it.multiplier).toFixed(1)),
      carbs_g: Number((it.baseCarbs * it.multiplier).toFixed(1)),
      fat_g: Number((it.baseFat * it.multiplier).toFixed(1)),
      fiber_g: Number((it.baseFiber * it.multiplier).toFixed(1)),
      source: it.source,
    }));

    activeQuestions.forEach((q) => {
      const idx = clarificationAnswers[q.id] ?? q.defaultIndex;
      const opt = q.options[idx];
      if (opt && opt.kcal_delta !== 0) {
        finalItems.push({
          name: `${q.question} (${opt.label})`,
          estimated_portion: locale === 'vi' ? 'Tinh chỉnh 1 chạm' : '1-tap adjustment',
          portion_multiplier: 1.0,
          kcal: opt.kcal_delta,
          protein_g: opt.protein_delta ?? 0,
          carbs_g: opt.carbs_delta ?? 0,
          fat_g: opt.fat_delta ?? 0,
          fiber_g: 0,
          source: 'clarification',
        });
      }
    });

    const isCalibratedPrecision = mode === 'precision' && profile.fist_width_mm !== null;
    const activeFlags = liveResult ? liveResult.flags : selectedPreset.flags;

    addMeal({
      meal_type: mealType,
      image_url: previewImageUrl,
      imageBlob: capturedBlob,
      scale_detected:
        liveResult?.scale_detected ?? (isCalibratedPrecision ? 'USER_FIST' : null),
      confidence: liveResult?.confidence ?? (isCalibratedPrecision ? 'high' : 'medium'),
      veggie_score: liveResult?.veggie_score ?? selectedPreset.veggie_score,
      high_sodium: activeFlags.high_sodium || extraFlags.high_sodium,
      high_sugar: activeFlags.high_sugar || extraFlags.high_sugar,
      low_veggie: activeFlags.low_veggie,
      has_caffeine: activeFlags.has_caffeine || extraFlags.has_caffeine,
      has_alcohol: activeFlags.has_alcohol,
      hydration_bonus_ml: totals.hydration_bonus_ml,
      coach_note: liveResult?.coach_note || selectedPreset.coach_note[locale],
      next_meal_suggestion:
        liveResult?.next_meal_suggestion || selectedPreset.next_meal_suggestion[locale],
      items: finalItems,
    });

    handleClose();
  };

  if (!cameraOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.camera.title}
      className="fixed inset-0 z-50 flex justify-center bg-[#1E2421]/50 backdrop-blur-xs sm:py-4 sm:px-4"
    >
      <div className="flex h-full w-full max-w-[440px] flex-col bg-[#FAF9F6] sm:rounded-[30px] sm:overflow-hidden shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#ECEAE3] bg-white px-4 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF4F0] text-[#2F7D63]">
              <Camera className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-[#1E2421]">
              {phase === 'result' ? t.camera.resultTitle : t.camera.title}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {phase === 'result' && (
              <button
                type="button"
                onClick={resetModal}
                className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F6] border border-[#E5E2D9] px-2.5 py-1 text-xs font-semibold text-[#5F6B66] hover:text-[#1E2421] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                {locale === 'vi' ? 'Chụp lại' : 'Retake'}
              </button>
            )}
            <button
              id="close-smart-camera-btn"
              type="button"
              onClick={handleClose}
              aria-label={t.common.close}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF9F6] text-[#5F6B66] hover:bg-[#EFECE4] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {/* PHASE 1: CAPTURE VIEW */}
          {phase === 'capture' && (
            <div className="space-y-4 animate-fade-up">
              {/* Precision Mode vs Quick Mode Toggle */}
              <div className="grid grid-cols-[1.45fr_1fr] gap-1.5 rounded-2xl border border-[#E5E2D9] bg-white p-1">
                <button
                  id="camera-mode-precision"
                  type="button"
                  onClick={() => setMode('precision')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    mode === 'precision'
                      ? 'bg-[#2F7D63] text-white shadow-xs'
                      : 'text-[#5F6B66] hover:text-[#1E2421]'
                  }`}
                >
                  <ClosedFistIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.camera.precisionMode}</span>
                </button>
                <button
                  id="camera-mode-quick"
                  type="button"
                  onClick={() => setMode('quick')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    mode === 'quick'
                      ? 'bg-[#2F7D63] text-white shadow-xs'
                      : 'text-[#5F6B66] hover:text-[#1E2421]'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.camera.quickMode}</span>
                </button>
              </div>

              {/* Viewfinder Card */}
              <div className="relative overflow-hidden rounded-[24px] bg-[#1E2421] p-4 text-white shadow-md">
                <div className="relative flex h-56 items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-br from-[#27322D] to-[#1A211E] overflow-hidden">
                  {/* Subtle plate guide */}
                  <div className="flex items-center gap-4">
                    <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full border-2 border-dashed border-white/45 bg-white/5">
                      <Camera className="h-7 w-7 text-white/75" />
                      <span className="mt-1.5 text-[11px] font-medium text-white/80">
                        {locale === 'vi' ? 'Đĩa ăn chính' : 'Main Plate'}
                      </span>
                    </div>

                    {mode === 'precision' && (
                      <div className="flex h-24 w-20 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#6EE0B8] bg-[#2F7D63]/25 px-2 text-center animate-soft-pop">
                        <ClosedFistIcon className="h-6 w-6 text-[#8BF0CB]" />
                        <span className="mt-1 text-[10px] font-semibold leading-tight text-[#D7FBE9]">
                          {locale === 'vi' ? 'Đặt nắm tay' : 'Place Fist'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Calibration Status Pill */}
                  <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white/95 backdrop-blur-xs">
                      <ClosedFistIcon className="h-3.5 w-3.5 text-[#6EE0B8]" />
                      {profile.fist_width_mm && profile.fist_length_mm
                        ? t.camera.fistReady(profile.fist_width_mm, profile.fist_length_mm)
                        : t.camera.fistNotCalibrated}
                    </span>
                    {!profile.fist_width_mm && (
                      <button
                        type="button"
                        onClick={() => {
                          setCameraOpen(false);
                          setRecalibrateModalOpen(true);
                        }}
                        className="rounded-full bg-[#2F7D63] px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                      >
                        {t.camera.calibrateNow}
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-center text-xs text-white/80 leading-relaxed">
                  {mode === 'precision' ? t.camera.precisionHint : t.camera.quickHint}
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  id="camera-upload-real-btn"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2F7D63] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#389073] cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  {t.camera.uploadPhoto}
                </button>
              </div>

              {/* Realistic Sample Meal Presets */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-[#5F6B66]">
                  {t.camera.trySampleTitle}
                </div>
                {CAMERA_MEAL_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    id={`camera-preset-${preset.id}`}
                    type="button"
                    onClick={() => startAnalysis(preset)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-[#ECEAE3] bg-white p-2.5 text-left transition-all hover:border-[#2F7D63]/50 hover:shadow-xs cursor-pointer"
                  >
                    <img
                      src={preset.image_url}
                      alt={preset.title[locale]}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-[#1E2421]">
                        {preset.title[locale]}
                      </div>
                      <div className="mt-0.5 text-xs font-medium text-[#5F6B66]">
                        {preset.subtitle[locale]}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-xl bg-[#EAF4F0] px-2.5 py-1.5 text-xs font-semibold text-[#2F7D63]">
                      {locale === 'vi' ? 'Phân tích' : 'Scan'}
                    </span>
                  </button>
                ))}
              </div>

              {/* Privacy Warning Demo Trigger */}
              <button
                id="camera-test-privacy-btn"
                type="button"
                onClick={() => startAnalysis(CAMERA_MEAL_PRESETS[0], undefined, true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#E5A13B]/40 bg-[#FDF5E6]/80 px-4 py-2.5 text-xs font-semibold text-[#8A5A12] hover:bg-[#FDF5E6] cursor-pointer"
              >
                <ShieldAlert className="h-4 w-4 text-[#B7791F]" />
                {t.camera.testPrivacyBtn}
              </button>
            </div>
          )}

          {/* PHASE 2: 1.5s AI ANALYZING ANIMATION */}
          {phase === 'analyzing' && (
            <div className="flex flex-col items-center justify-center py-10 space-y-5 animate-fade-up">
              <div className="relative h-52 w-52 overflow-hidden rounded-[28px] border-4 border-white shadow-lg">
                <img
                  src={previewImageUrl}
                  alt="Analyzing meal"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-[#1E2421]/20" />
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-transparent via-[#6EE0B8] to-transparent animate-scan-line" />
              </div>

              <div className="w-full max-w-[300px] space-y-2.5 rounded-2xl border border-[#ECEAE3] bg-white p-4">
                {[
                  { idx: 1, text: t.camera.analyzingStep1 },
                  { idx: 2, text: t.camera.analyzingStep2 },
                  { idx: 3, text: t.camera.analyzingStep3 },
                ].map((st) => {
                  const done = analyzeStep > st.idx;
                  const active = analyzeStep === st.idx;
                  return (
                    <div key={st.idx} className="flex items-center gap-2.5 text-xs">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          done
                            ? 'bg-[#2F7D63] text-white'
                            : active
                              ? 'bg-[#EAF4F0] text-[#2F7D63] animate-pulse'
                              : 'bg-[#F0EFE9] text-[#9BA39F]'
                        }`}
                      >
                        {done ? <Check className="h-3 w-3" /> : st.idx}
                      </span>
                      <span
                        className={
                          done || active
                            ? 'font-semibold text-[#1E2421]'
                            : 'font-medium text-[#8E9893]'
                        }
                      >
                        {st.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PHASE 2B: PRIVACY GUARD DEMO STATE */}
          {phase === 'privacy_warning' && (
            <div className="py-8 space-y-4 animate-fade-up">
              <div className="rounded-[24px] border border-[#E5A13B]/45 bg-[#FDF5E6] p-5 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5A13B]/20 text-[#9A6518]">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-[#7C5214]">
                  {t.camera.privacyBlockedTitle}
                </h3>
                <p className="text-xs leading-relaxed text-[#6E4E1E]">
                  {t.camera.privacyBlockedBody}
                </p>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-[#8A5A12]">
                  <code>privacy_warning: true</code>
                </div>
              </div>

              <button
                id="privacy-retake-btn"
                type="button"
                onClick={resetModal}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2F7D63] py-3.5 text-sm font-semibold text-white hover:bg-[#225E4A] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                {t.camera.retakeBtn}
              </button>
            </div>
          )}

          {/* PHASE 3: INTERACTIVE ANALYSIS RESULT */}
          {phase === 'result' && (
            <div className="space-y-4 pb-6 animate-fade-up">
              {/* Top Preview + Live Summary */}
              <div className="overflow-hidden rounded-[22px] border border-[#ECEAE3] bg-white shadow-2xs">
                <div className="flex gap-3.5 p-3.5">
                  <img
                    src={previewImageUrl}
                    alt="Scanned meal"
                    className="h-22 w-22 shrink-0 rounded-2xl object-cover border border-[#ECEAE3]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {liveResult && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF5FD] px-2.5 py-0.5 text-[10px] font-bold text-[#1D6FA8]">
                          <Sparkles className="h-3 w-3" />
                          Gemini Vision
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4F0] px-2.5 py-0.5 text-[10px] font-bold text-[#225E4A]">
                        <ClosedFistIcon className="h-3 w-3" />
                        {mode === 'precision' && profile.fist_width_mm
                          ? t.camera.scaleUserFist(profile.fist_width_mm)
                          : t.camera.scaleQuick}
                      </span>
                      <span className="rounded-full bg-[#FAF9F6] border border-[#E5E2D9] px-2 py-0.5 text-[10px] font-semibold text-[#5F6B66]">
                        {(liveResult?.confidence ?? (mode === 'precision' && profile.fist_width_mm ? 'high' : 'medium')) === 'high'
                          ? t.camera.confidenceHigh
                          : t.camera.confidenceMedium}
                      </span>
                    </div>

                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span
                        id="camera-live-kcal"
                        className="text-2xl font-bold text-[#1E2421] tabular-nums"
                      >
                        {formatNumber(totals.kcal, locale)}
                      </span>
                      <span className="text-xs font-semibold text-[#5F6B66]">kcal</span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-[#5F6B66] tabular-nums">
                      <span>
                        {t.macros.shortProtein} {totals.protein_g}g
                      </span>
                      <span>
                        {t.macros.shortCarbs} {totals.carbs_g}g
                      </span>
                      <span>
                        {t.macros.shortFat} {totals.fat_g}g
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[#2F7D63]">
                        <Leaf className="h-3 w-3" />
                        {t.macros.shortFiber} {totals.fiber_g}g
                      </span>
                    </div>
                  </div>
                </div>

                {/* Meal Type Selector */}
                <div className="border-t border-[#F2F0E9] bg-[#FAF9F6]/70 px-3.5 py-2.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {MEAL_TYPES.map((mt) => (
                      <button
                        key={mt}
                        type="button"
                        onClick={() => setMealType(mt)}
                        className={`rounded-xl py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                          mealType === mt
                            ? 'bg-[#2F7D63] text-white'
                            : 'bg-white text-[#5F6B66] border border-[#E5E2D9]'
                        }`}
                      >
                        {t.meals[mt]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Smart Hydration Bonus Preview */}
              {totals.hydration_bonus_ml > 0 && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#3B9AE1]/25 bg-[#EBF5FD] px-3.5 py-2.5 text-xs font-semibold text-[#1D6FA8]">
                  <Droplets className="h-4 w-4 shrink-0 text-[#3B9AE1]" />
                  <span>{t.camera.hydrationPreview(totals.hydration_bonus_ml)}</span>
                </div>
              )}

              {/* 1-Tap Hidden-Calorie Clarification Questions */}
              {activeQuestions.length > 0 && (
                <div className="rounded-2xl border border-[#ECEAE3] bg-white p-4 space-y-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E2421]">
                    <Sparkles className="h-4 w-4 text-[#E5A13B]" />
                    <span>{t.camera.hiddenCalorieTitle}</span>
                  </div>

                  {activeQuestions.map((q) => {
                    const selectedIdx = clarificationAnswers[q.id] ?? q.defaultIndex;
                    return (
                      <div key={q.id} className="space-y-1.5">
                        <div className="text-xs font-semibold text-[#3D4742]">
                          {q.question}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {q.options.map((opt, idx) => {
                            const active = selectedIdx === idx;
                            const deltaStr =
                              opt.kcal_delta === 0
                                ? '0 kcal'
                                : `${opt.kcal_delta > 0 ? '+' : ''}${opt.kcal_delta} kcal`;
                            return (
                              <button
                                key={idx}
                                id={`clarify-${q.id}-${idx}`}
                                type="button"
                                onClick={() =>
                                  setClarificationAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: idx,
                                  }))
                                }
                                className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center transition-all cursor-pointer ${
                                  active
                                    ? 'border-[#2F7D63] bg-[#EAF4F0] text-[#225E4A]'
                                    : 'border-[#ECEAE3] bg-[#FAF9F6] text-[#5F6B66] hover:bg-white'
                                }`}
                              >
                                <span className="text-[11px] font-semibold leading-tight">
                                  {opt.label}
                                </span>
                                <span className="mt-0.5 text-[10px] font-bold tabular-nums opacity-80">
                                  {deltaStr}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Editable Meal Items with 0.5x - 1.5x Portion Slider */}
              <div className="rounded-2xl border border-[#ECEAE3] bg-white p-4 space-y-3">
                <div className="text-xs font-bold text-[#1E2421]">
                  {t.camera.itemsHeader}
                </div>

                <div className="space-y-3">
                  {draftItems.map((item) => {
                    const itemKcal = Math.round(item.baseKcal * item.multiplier);
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#F0EFE9] bg-[#FAF9F6]/70 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#1E2421]">{item.name}</div>
                            <div className="text-[11px] text-[#5F6B66]">
                              {item.estimated_portion}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-bold text-[#1E2421] tabular-nums">
                              {itemKcal} kcal
                            </span>
                            {draftItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftItems((prev) =>
                                    prev.filter((x) => x.id !== item.id)
                                  )
                                }
                                aria-label={t.common.delete}
                                className="text-[#8E9893] hover:text-[#1E2421] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-[10px] font-semibold text-[#5F6B66] shrink-0">
                            {t.camera.portionLabel}
                          </span>
                          <input
                            type="range"
                            min={0.5}
                            max={1.5}
                            step={0.1}
                            value={item.multiplier}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setDraftItems((prev) =>
                                prev.map((x) =>
                                  x.id === item.id ? { ...x, multiplier: val } : x
                                )
                              );
                            }}
                            className="readyby-slider flex-1"
                          />
                          <span className="w-9 text-right text-[11px] font-bold text-[#2F7D63] tabular-nums">
                            {item.multiplier.toFixed(1)}x
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Text / Voice Add-on Bar */}
                <form onSubmit={handleAddAddon} className="pt-1">
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <input
                        id="camera-addon-input"
                        type="text"
                        value={addonText}
                        onChange={(e) => setAddonText(e.target.value)}
                        placeholder={
                          listeningVoice
                            ? t.dashboard.voiceListening
                            : t.camera.addonPlaceholder
                        }
                        className="w-full rounded-xl border border-[#DFDCD2] bg-[#FAF9F6] py-2.5 pl-3 pr-9 text-xs text-[#1E2421] placeholder:text-[#8E9893] focus:border-[#2F7D63] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleVoiceSim}
                        aria-label="Voice add-on"
                        className={`absolute right-1.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg cursor-pointer ${
                          listeningVoice
                            ? 'bg-[#2F7D63] text-white animate-pulse'
                            : 'text-[#2F7D63] hover:bg-[#EAF4F0]'
                        }`}
                      >
                        <Mic className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      id="camera-addon-submit"
                      type="submit"
                      disabled={!addonText.trim()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#2F7D63] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#225E4A] disabled:opacity-45 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t.camera.addonBtn}
                    </button>
                  </div>
                </form>
              </div>

              {/* Friendly AI Coach Note & Next Meal Suggestion */}
              <div className="rounded-2xl border border-[#2F7D63]/20 bg-[#EAF4F0]/60 p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#225E4A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#2F7D63]" />
                  {t.camera.coachTitle}
                </div>
                <p className="text-xs leading-relaxed text-[#2D3A34]">
                  {liveResult?.coach_note || selectedPreset.coach_note[locale]}
                </p>
                <div className="rounded-xl bg-white/80 px-3 py-2 text-[11px] leading-relaxed text-[#4E5B55]">
                  <strong className="text-[#2F7D63]">{t.camera.nextMealLabel}: </strong>
                  {liveResult?.next_meal_suggestion ||
                    selectedPreset.next_meal_suggestion[locale]}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Save CTA in Result Phase */}
        {phase === 'result' && (
          <div className="border-t border-[#ECEAE3] bg-white px-4 py-3.5">
            <button
              id="camera-save-meal-btn"
              type="button"
              onClick={handleSaveMeal}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2F7D63] py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#225E4A] cursor-pointer"
            >
              <Check className="h-4 w-4" />
              {t.camera.saveMealCta} · {formatNumber(totals.kcal, locale)} kcal
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
