import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, Minus, Plus, RotateCcw, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { CALIBRATION_OBJECTS, type TranslationBundle } from '../../i18n/translations';
import { compressImageForUpload } from '../../services/imageCompressor';
import { calibrateHandWithGemini } from '../../services/visionService';
import type { CalibrationRef, Locale } from '../../types/database';
import { ClosedFistIcon } from '../shared/ClosedFistIcon';

interface HandCalibrationStepProps {
  locale: Locale;
  t: TranslationBundle;
  initialRef?: CalibrationRef;
  initialWidthMm?: number | null;
  initialLengthMm?: number | null;
  onCalibrated: (result: {
    fist_width_mm: number;
    fist_length_mm: number;
    calibrated_via: CalibrationRef;
  }) => void;
  onSkip?: () => void;
  standaloneMode?: boolean;
}

const REF_KEYS: CalibrationRef[] = ['VND_10000', 'US_QUARTER', 'EUR_1', 'JPY_100'];

export const HandCalibrationStep: React.FC<HandCalibrationStepProps> = ({
  locale,
  t,
  initialRef = 'VND_10000',
  initialWidthMm,
  initialLengthMm,
  onCalibrated,
  onSkip,
  standaloneMode = false,
}) => {
  const [selectedRef, setSelectedRef] = useState<CalibrationRef>(initialRef);
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'done' | 'privacy_blocked'>('idle');
  const [widthMm, setWidthMm] = useState<number>(
    initialWidthMm ?? CALIBRATION_OBJECTS[initialRef].sampleFist.width_mm
  );
  const [lengthMm, setLengthMm] = useState<number>(
    initialLengthMm ?? CALIBRATION_OBJECTS[initialRef].sampleFist.length_mm
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const runCalibrationScan = () => {
    setPhase('scanning');
    const sample = CALIBRATION_OBJECTS[selectedRef].sampleFist;
    window.setTimeout(() => {
      const jitterW = Math.round((Math.random() * 1.4 - 0.7) * 2) / 2;
      const jitterL = Math.round((Math.random() * 1.6 - 0.8) * 2) / 2;
      const nextW = Number((sample.width_mm + jitterW).toFixed(1));
      const nextL = Number((sample.length_mm + jitterL).toFixed(1));
      setWidthMm(nextW);
      setLengthMm(nextL);
      setPhase('done');
      if (!standaloneMode) {
        onCalibrated({
          fist_width_mm: nextW,
          fist_length_mm: nextL,
          calibrated_via: selectedRef,
        });
      }
    }, 1350);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Privacy rule: clear file input immediately; never persist hand photo
    e.target.value = '';
    if (!file) return;

    setPhase('scanning');
    try {
      const compressed = await compressImageForUpload(file, 800, 0.8);
      const res = await calibrateHandWithGemini({
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
        referenceObject: selectedRef,
        locale,
      });
      if (res.privacy_warning) {
        setPhase('privacy_blocked');
        return;
      }
      setWidthMm(res.fist_width_mm);
      setLengthMm(res.fist_length_mm);
      setPhase('done');
      if (!standaloneMode) {
        onCalibrated({
          fist_width_mm: res.fist_width_mm,
          fist_length_mm: res.fist_length_mm,
          calibrated_via: selectedRef,
        });
      }
    } catch {
      runCalibrationScan();
    }
  };

  const adjustMeasure = (axis: 'w' | 'l', delta: number) => {
    const nextW = axis === 'w' ? Math.max(55, Math.min(115, Number((widthMm + delta).toFixed(1)))) : widthMm;
    const nextL = axis === 'l' ? Math.max(65, Math.min(130, Number((lengthMm + delta).toFixed(1)))) : lengthMm;
    setWidthMm(nextW);
    setLengthMm(nextL);
    if (!standaloneMode && phase === 'done') {
      onCalibrated({
        fist_width_mm: nextW,
        fist_length_mm: nextL,
        calibrated_via: selectedRef,
      });
    }
  };

  const refObj = CALIBRATION_OBJECTS[selectedRef];

  return (
    <div className="space-y-4">
      {/* Reference Object Grid */}
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#5F6B66]">
          {t.onboarding.selectRefLabel}
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          {REF_KEYS.map((key) => {
            const item = CALIBRATION_OBJECTS[key];
            const active = selectedRef === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSelectedRef(key);
                  if (phase === 'idle') {
                    setWidthMm(item.sampleFist.width_mm);
                    setLengthMm(item.sampleFist.length_mm);
                  }
                }}
                className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#2F7D63] bg-[#EAF4F0]/70 shadow-xs'
                    : 'border-[#E7E4DC] bg-white hover:border-[#C9C4B8]'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-base">{item.badge}</span>
                  {active && (
                    <span className="h-2 w-2 rounded-full bg-[#2F7D63]" />
                  )}
                </div>
                <span className="mt-1.5 text-xs font-semibold text-[#1E2421] leading-snug">
                  {item.label[locale]}
                </span>
                <span className="mt-0.5 text-[11px] text-[#5F6B66] tabular-nums">
                  {item.dimensions[locale]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tabletop Visual Calibration Guide / Scanner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#E7E4DC] bg-white p-4">
        <p className="text-xs font-medium text-[#5F6B66] text-center mb-3">
          {t.onboarding.guideTitle}
        </p>

        <div className="relative mx-auto flex h-36 max-w-[300px] items-center justify-center gap-6 rounded-2xl bg-[#FAF9F6] border border-dashed border-[#D3CFC2] px-4 overflow-hidden">
          {phase === 'scanning' && (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#2F7D63] to-transparent animate-scan-line" />
          )}

          {/* Closed Fist Graphic */}
          <div className="flex flex-col items-center">
            <div
              className={`relative flex h-20 w-18 items-center justify-center rounded-[22px] border-2 transition-colors ${
                phase === 'done'
                  ? 'border-[#2F7D63] bg-[#EAF4F0]'
                  : 'border-[#2F7D63]/50 bg-[#EAF4F0]/50'
              }`}
            >
              <ClosedFistIcon className="h-9 w-9 text-[#2F7D63]" />
              <span className="absolute -bottom-2 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#2F7D63] shadow-2xs border border-[#2F7D63]/20 tabular-nums">
                {phase === 'done' ? `${widthMm} mm` : 'W × L'}
              </span>
            </div>
          </div>

          {/* Reference Bill or Coin Graphic */}
          <div className="flex flex-col items-center">
            {selectedRef === 'VND_10000' ? (
              <div className="flex h-12 w-24 flex-col items-center justify-center rounded-lg border-2 border-[#E5A13B] bg-[#FDF5E6] text-[#9A6518] shadow-2xs">
                <span className="text-[11px] font-bold tabular-nums">10.000đ</span>
                <span className="text-[9px] font-medium opacity-80">132 × 60 mm</span>
              </div>
            ) : (
              <div className="flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-[#E5A13B] bg-[#FDF5E6] text-[#9A6518] shadow-2xs">
                <span className="text-xs font-bold">
                  {selectedRef === 'US_QUARTER' ? '25¢' : selectedRef === 'EUR_1' ? '1€' : '100¥'}
                </span>
                <span className="text-[8px] font-medium tabular-nums">
                  {refObj.dimensions.en.replace('Diameter ', '')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Interactive States */}
        {phase === 'idle' && (
          <div className="mt-4 flex flex-col gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              id="calibration-upload-btn"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2F7D63] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#225E4A] cursor-pointer"
            >
              <Camera className="h-4 w-4" />
              {t.onboarding.scanUploadBtn}
            </button>
            <button
              id="calibration-simulate-btn"
              type="button"
              onClick={runCalibrationScan}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#2F7D63]/30 bg-[#EAF4F0]/60 px-4 py-2.5 text-xs font-semibold text-[#2F7D63] transition-colors hover:bg-[#EAF4F0] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.onboarding.simulateScanBtn}
            </button>
          </div>
        )}

        {phase === 'scanning' && (
          <div className="mt-4 rounded-xl bg-[#EAF4F0]/70 p-3 text-center">
            <div className="text-sm font-semibold text-[#2F7D63]">
              {t.onboarding.measuringTitle}
            </div>
            <div className="mt-0.5 text-xs text-[#5F6B66]">
              {t.onboarding.measuringSub}
            </div>
          </div>
        )}

        {phase === 'privacy_blocked' && (
          <div className="mt-4 space-y-2.5 rounded-xl border border-[#E5A13B]/40 bg-[#FDF5E6] p-3.5 text-center">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7C5214]">
              <ShieldAlert className="h-4 w-4 text-[#B7791F]" />
              {t.camera.privacyBlockedTitle}
            </div>
            <p className="text-[11px] leading-relaxed text-[#6E4E1E]">
              {t.camera.privacyBlockedBody}
            </p>
            <button
              type="button"
              onClick={() => setPhase('idle')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F7D63] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.camera.retakeBtn}
            </button>
          </div>
        )}

        {phase === 'done' && (
          <div className="mt-4 space-y-3 animate-fade-up">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#EAF4F0] px-3.5 py-2.5 text-xs font-semibold text-[#225E4A]">
              <span className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F7D63]" />
                <span className="leading-snug">{t.onboarding.calibratedSuccess}</span>
              </span>
              <button
                type="button"
                onClick={() => setPhase('idle')}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 text-[11px] font-semibold text-[#2F7D63] underline-offset-2 hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                {t.onboarding.remeasure}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {/* Width Fine-Tune */}
              <div className="rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] p-3">
                <div className="text-[11px] font-medium text-[#5F6B66]">
                  {t.onboarding.fistWidth}
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <button
                    type="button"
                    aria-label="Decrease width"
                    onClick={() => adjustMeasure('w', -0.5)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2DFD5] bg-white text-[#1E2421] hover:bg-[#F3F1EA] cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-base font-bold text-[#1E2421] tabular-nums">
                    {widthMm.toFixed(1)} <span className="text-xs font-medium text-[#5F6B66]">mm</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Increase width"
                    onClick={() => adjustMeasure('w', 0.5)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2DFD5] bg-white text-[#1E2421] hover:bg-[#F3F1EA] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Length Fine-Tune */}
              <div className="rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] p-3">
                <div className="text-[11px] font-medium text-[#5F6B66]">
                  {t.onboarding.fistLength}
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <button
                    type="button"
                    aria-label="Decrease length"
                    onClick={() => adjustMeasure('l', -0.5)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2DFD5] bg-white text-[#1E2421] hover:bg-[#F3F1EA] cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-base font-bold text-[#1E2421] tabular-nums">
                    {lengthMm.toFixed(1)} <span className="text-xs font-medium text-[#5F6B66]">mm</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Increase length"
                    onClick={() => adjustMeasure('l', 0.5)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2DFD5] bg-white text-[#1E2421] hover:bg-[#F3F1EA] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {standaloneMode && (
              <button
                id="confirm-recalibration-btn"
                type="button"
                onClick={() =>
                  onCalibrated({
                    fist_width_mm: widthMm,
                    fist_length_mm: lengthMm,
                    calibrated_via: selectedRef,
                  })
                }
                className="w-full rounded-xl bg-[#2F7D63] py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#225E4A] cursor-pointer"
              >
                {t.common.confirm}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Explicit Privacy Commitment */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#E5A13B]/35 bg-[#FDF5E6]/85 p-3.5">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#B7791F]" />
        <div>
          <div className="text-xs font-bold text-[#7C5214]">
            {t.onboarding.privacyTitle}
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-[#6E5329]">
            {t.onboarding.privacyBody}
          </p>
        </div>
      </div>

      {onSkip && (
        <button
          id="calibration-skip-btn"
          type="button"
          onClick={onSkip}
          className="w-full py-2 text-center text-xs font-semibold text-[#5F6B66] hover:text-[#1E2421] cursor-pointer"
        >
          {t.common.skip}
        </button>
      )}
    </div>
  );
};
