import React, { useState } from 'react';
import { Mic, Plus, X } from 'lucide-react';
import { useReadyBy } from '../../context/ReadyByContext';
import type { MealType } from '../../types/database';

interface QuickAddDrawerProps {
  open: boolean;
  defaultMealType: MealType;
  onClose: () => void;
}

const SUGGESTIONS = {
  vi: [
    '1 bát canh rau ngót thịt nạc',
    '1 lát bánh mì sandwich',
    '1 ly cà phê sữa đá ít đường',
    '1 đĩa rau luộc chấm kho quẹt',
    '1 quả trứng luộc',
    '1 hộp sữa chua không đường',
  ],
  en: [
    '1 bowl leafy veggie soup',
    '1 slice sandwich bread',
    '1 iced milk coffee (less sweet)',
    '1 plate steamed greens',
    '1 boiled egg',
    '1 cup plain yogurt',
  ],
};

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const QuickAddDrawer: React.FC<QuickAddDrawerProps> = ({
  open,
  defaultMealType,
  onClose,
}) => {
  const { locale, t, quickAddToMealType } = useReadyBy();
  const [mealType, setMealType] = useState<MealType>(defaultMealType);
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);

  React.useEffect(() => {
    setMealType(defaultMealType);
  }, [defaultMealType, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    quickAddToMealType(mealType, text);
    setText('');
    onClose();
  };

  const triggerSimulatedVoice = () => {
    setListening(true);
    window.setTimeout(() => {
      setText(
        locale === 'vi'
          ? '1 bát canh rau ngót thịt nạc'
          : '1 bowl leafy veggie soup'
      );
      setListening(false);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1E2421]/35 backdrop-blur-[2px]">
      <div className="animate-fade-up w-full max-w-[440px] rounded-t-[28px] bg-[#FAF9F6] p-5 pb-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#1E2421]">{t.dashboard.quickAddTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#5F6B66] border border-[#ECEAE3] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Meal Type Selector */}
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {MEAL_TYPES.map((mt) => (
            <button
              key={mt}
              type="button"
              onClick={() => setMealType(mt)}
              className={`rounded-xl py-2 text-xs font-semibold transition-colors cursor-pointer ${
                mealType === mt
                  ? 'bg-[#2F7D63] text-white'
                  : 'bg-white text-[#5F6B66] border border-[#ECEAE3]'
              }`}
            >
              {t.meals[mt]}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
          <div className="relative">
            <input
              id="quick-add-input"
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                listening ? t.dashboard.voiceListening : t.dashboard.quickAddPlaceholder
              }
              autoFocus
              className="w-full rounded-2xl border border-[#DFDCD2] bg-white py-3.5 pl-4 pr-12 text-sm text-[#1E2421] placeholder:text-[#8E9893] focus:border-[#2F7D63] focus:outline-none"
            />
            <button
              type="button"
              onClick={triggerSimulatedVoice}
              aria-label="Voice input"
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                listening
                  ? 'bg-[#2F7D63] text-white animate-pulse'
                  : 'bg-[#EAF4F0] text-[#2F7D63] hover:bg-[#D8ECE3]'
              }`}
            >
              <Mic className="h-4 w-4" />
            </button>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-[#5F6B66] mb-1.5">
              {t.dashboard.quickAddHint}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS[locale].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setText(chip)}
                  className="rounded-full border border-[#E5E2D9] bg-white px-3 py-1 text-xs font-medium text-[#3D4742] hover:border-[#2F7D63] hover:text-[#2F7D63] cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <button
            id="quick-add-submit-btn"
            type="submit"
            disabled={!text.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2F7D63] py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#225E4A] disabled:opacity-45 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {t.dashboard.quickAddSubmit}
          </button>
        </form>
      </div>
    </div>
  );
};
